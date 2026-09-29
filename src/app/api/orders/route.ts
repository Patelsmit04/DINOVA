import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { emitShopOrderEvent } from "@/lib/order-events";
import { getPlanLimit, isSubscriptionUsable } from "@/lib/subscription";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { calculateBillTotals, OrderItemInput } from "@/lib/billing-calc";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: { shopId: session.shopId },
    orderBy: { createdAt: "desc" },
    include: {
      statusEvents: {
        orderBy: { createdAt: "asc" },
      },
      bill: {
        select: {
          id: true,
          token: true,
          paymentStatus: true,
          paymentMethod: true,
        },
      },
    },
  });

  return NextResponse.json(orders, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { shopSlug, shopId, customerName, customerPhone, tableNumber, deliveryAddress, notes, items, clientRequestId, billToken: clientBillToken } = body;

    const identifier = shopSlug || shopId;
    if (!identifier || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "Missing required fields or empty items" }, { status: 400 });
    }

    const shop = await prisma.shop.findFirst({
      where: {
        OR: [
          { slug: identifier },
          { id: identifier },
        ],
      },
      select: {
        id: true,
        businessName: true,
        saveOrdersToDb: true,
        orderDeliveryMethod: true,
        isSuspended: true,
        taxes: {
          where: { isEnabled: true },
        },
        subscription: {
          select: {
            plan: true,
            status: true,
            endDate: true,
            graceEndsAt: true,
          },
        },
      },
    });

    if (!shop) {
      return NextResponse.json({ success: false, error: "Shop not found" }, { status: 404 });
    }

    if (shop.isSuspended) {
      return NextResponse.json(
        { success: false, error: "Restaurant account is suspended" },
        { status: 403 }
      );
    }

    if (!isSubscriptionUsable(shop.subscription)) {
      return NextResponse.json(
        { success: false, error: "Subscription expired. Please renew to continue receiving orders." },
        { status: 402 }
      );
    }

    const planLimit = getPlanLimit(shop.subscription?.plan);
    if (planLimit.maxOrdersPerMonth !== null) {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const monthlyCount = await prisma.order.count({
        where: {
          shopId: shop.id,
          createdAt: { gte: monthStart },
        },
      });

      if (monthlyCount >= planLimit.maxOrdersPerMonth) {
        return NextResponse.json(
          {
            success: false,
            error: `Monthly order limit reached (${planLimit.maxOrdersPerMonth}). Upgrade your plan to continue.`,
          },
          { status: 403 }
        );
      }
    }

    // Fetch products from database to ensure authoritative pricing
    const productIds = (items as any[]).map((i) => i.productId).filter(Boolean);
    const productNames = (items as any[]).map((i) => i.name).filter(Boolean);

    const dbProducts = await prisma.product.findMany({
      where: {
        shopId: shop.id,
        OR: [
          ...(productIds.length > 0 ? [{ id: { in: productIds } }] : []),
          ...(productNames.length > 0 ? [{ name: { in: productNames } }] : []),
        ],
      },
    });

    const verifiedItems: OrderItemInput[] = (items as any[]).map((rawItem) => {
      const matched = dbProducts.find(
        (p) => p.id === rawItem.productId || p.name.toLowerCase() === String(rawItem.name || "").toLowerCase()
      );

      const quantity = Math.max(1, parseInt(rawItem.quantity, 10) || 1);
      const price = matched ? matched.price : (Number(rawItem.price) || 0);

      return {
        productId: matched?.id || rawItem.productId,
        name: matched?.name || String(rawItem.name || "Item"),
        price,
        quantity,
        categoryId: matched?.categoryId || rawItem.categoryId || null,
        unit: matched?.unit || rawItem.unit || null,
        foodType: matched?.foodType || rawItem.foodType || "NA",
      };
    });

    // Authoritative calculation of Subtotal, Taxes, and Grand Total
    const calculated = calculateBillTotals(verifiedItems, shop.taxes);
    const itemsJson = JSON.stringify(verifiedItems);

    // Rapid duplicate submission guard (5 second window)
    const fiveSecondsAgo = new Date(Date.now() - 5000);
    const recentDuplicate = await prisma.order.findFirst({
      where: {
        shopId: shop.id,
        tableNumber: tableNumber || null,
        customerPhone: customerPhone || null,
        items: itemsJson,
        createdAt: { gte: fiveSecondsAgo },
      },
      include: {
        bill: { select: { token: true } },
      },
    });

    if (recentDuplicate) {
      return NextResponse.json({
        success: true,
        saved: true,
        orderId: recentDuplicate.id,
        orderNumber: recentDuplicate.orderNumber,
        trackingToken: recentDuplicate.trackingToken,
        billToken: recentDuplicate.bill?.token || null,
        order: {
          id: recentDuplicate.id,
          orderNumber: recentDuplicate.orderNumber,
          trackingToken: recentDuplicate.trackingToken,
          subtotal: recentDuplicate.subtotal,
          grandTotal: recentDuplicate.grandTotal,
        },
        idempotent: true,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const lastOrder = await tx.order.findFirst({
        where: { shopId: shop.id },
        orderBy: { orderNumber: "desc" },
        select: { orderNumber: true },
      });

      // 1. Determine the Bill to attach to
      let activeBill = null;

      // 1a. If client passed explicit billToken from active dining session, verify and reuse
      if (clientBillToken) {
        activeBill = await tx.bill.findFirst({
          where: {
            shopId: shop.id,
            token: clientBillToken,
            paymentStatus: { not: "PAID" },
          },
        });
      }

      // 1b. If no explicit billToken, find active UNPAID bill for this table within 2.5 hr window
      if (!activeBill && tableNumber) {
        const rawDigits = String(tableNumber).replace(/[^0-9]/g, "");
        const twoAndHalfHoursAgo = new Date(Date.now() - 2.5 * 60 * 60 * 1000);
        activeBill = await tx.bill.findFirst({
          where: {
            shopId: shop.id,
            paymentStatus: {
              not: "PAID",
            },
            createdAt: {
              gte: twoAndHalfHoursAgo,
            },
            OR: [
              { tableNumber: tableNumber },
              ...(rawDigits ? [{ tableNumber: rawDigits }, { tableNumber: `Table ${rawDigits}` }, { tableNumber: `table ${rawDigits}` }] : []),
            ],
          },
          orderBy: {
            createdAt: "desc",
          },
        });
      }

      if (!activeBill) {
        const existingCount = await tx.bill.count({ where: { shopId: shop.id } });
        const billNumber = `DIN-${String(existingCount + 1).padStart(5, "0")}`;
        
        activeBill = await tx.bill.create({
          data: {
            shopId: shop.id,
            billNumber,
            tableNumber: tableNumber || null,
            paymentStatus: "UNPAID",
          }
        });
      }

      // 2. Create the Order linked to the active Bill with authoritative numbers
      const created = await tx.order.create({
        data: {
          shopId: shop.id,
          orderNumber: (lastOrder?.orderNumber ?? 0) + 1,
          customerName: customerName || null,
          customerPhone: customerPhone || null,
          tableNumber: tableNumber || null,
          deliveryAddress: deliveryAddress || null,
          notes: notes || null,
          items: itemsJson,
          subtotal: calculated.subtotal,
          taxBreakdown: calculated.taxBreakdown.length > 0 ? JSON.stringify(calculated.taxBreakdown) : null,
          grandTotal: calculated.grandTotal,
          billId: activeBill.id,
        },
      });

      await tx.orderStatusEvent.create({
        data: {
          orderId: created.id,
          shopId: shop.id,
          fromStatus: null,
          status: "PENDING",
          actor: "CUSTOMER",
          reason: "Order placed by diner",
        },
      });

      return { order: created, bill: activeBill };
    });

    const order = result.order;
    const billToken = result.bill.token;

    emitShopOrderEvent(shop.id, {
      type: "order-created",
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      tableNumber: order.tableNumber,
      createdAt: order.createdAt,
      grandTotal: order.grandTotal,
    });

    if (customerPhone) {
      const origin = new URL(request.url).origin;
      const trackingUrl = `${origin}/track/${order.trackingToken}`;
      const msg = `🛒 *Order Received — ${shop.businessName}*\n\nYour order #${order.orderNumber} has been received!\nTotal: ₹${order.grandTotal.toFixed(2)}\n\n📍 Track your order status live here:\n${trackingUrl}`;
      void sendWhatsAppMessage(customerPhone, msg);
    }

    return NextResponse.json(
      {
        success: true,
        saved: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
        billToken,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          trackingToken: order.trackingToken,
          subtotal: order.subtotal,
          grandTotal: order.grandTotal,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[Order Creation Error]:", error);
    return NextResponse.json({ success: false, error: "Something went wrong creating order" }, { status: 500 });
  }
}
