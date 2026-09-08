import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { consolidateOrders } from "@/lib/billing-calc";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!token || token === "null" || token === "undefined" || token.trim() === "") {
      return NextResponse.json({ error: "Invalid bill token" }, { status: 400 });
    }

    const cleanToken = decodeURIComponent(token).trim();
    const isStrictNum = /^\d+$/.test(cleanToken);
    const orderNum = isStrictNum ? parseInt(cleanToken, 10) : NaN;

    const shopSelect = {
      slug: true,
      businessName: true,
      logoUrl: true,
      address: true,
      gstNumber: true,
      upiId: true,
      paymentQrImageUrl: true,
      taxes: true,
    };

    // 1. Direct Bill lookup across token, id, billNumber, or connected order
    let bill = await prisma.bill.findFirst({
      where: {
        OR: [
          { token: cleanToken },
          { id: cleanToken },
          { billNumber: cleanToken },
          { billNumber: cleanToken.toUpperCase() },
          { billNumber: cleanToken.toLowerCase() },
          {
            orders: {
              some: {
                OR: [
                  { id: cleanToken },
                  { trackingToken: cleanToken },
                  ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
                ],
              },
            },
          },
        ],
      },
      include: {
        orders: {
          orderBy: { createdAt: "asc" },
        },
        shop: { select: shopSelect },
      },
    });

    // 2. Fallback: Lookup by Order identifier and retrieve or attach to its Bill
    if (!bill) {
      const matchingOrder = await prisma.order.findFirst({
        where: {
          OR: [
            { id: cleanToken },
            { trackingToken: cleanToken },
            ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
          ],
        },
        orderBy: { createdAt: "desc" },
      });

      if (matchingOrder) {
        if (matchingOrder.billId) {
          bill = await prisma.bill.findUnique({
            where: { id: matchingOrder.billId },
            include: {
              orders: {
                orderBy: { createdAt: "asc" },
              },
              shop: { select: shopSelect },
            },
          });
        }

        if (!bill) {
          // On-demand create a bill for this order so preview bill always succeeds
          const existingCount = await prisma.bill.count({ where: { shopId: matchingOrder.shopId } });
          const billNumber = `DIN-${String(existingCount + 1).padStart(5, "0")}`;
          const newBill = await prisma.bill.create({
            data: {
              shopId: matchingOrder.shopId,
              billNumber,
              tableNumber: matchingOrder.tableNumber,
              paymentStatus: "UNPAID",
            },
          });
          await prisma.order.update({
            where: { id: matchingOrder.id },
            data: { billId: newBill.id },
          });
          bill = await prisma.bill.findUnique({
            where: { id: newBill.id },
            include: {
              orders: {
                orderBy: { createdAt: "asc" },
              },
              shop: { select: shopSelect },
            },
          });
        }
      }
    }

    // 3. Fallback: Check if cleanToken refers to a Table Number with an open bill
    if (!bill) {
      const rawDigits = cleanToken.replace(/[^0-9]/g, "");
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      bill = await prisma.bill.findFirst({
        where: {
          createdAt: { gte: oneDayAgo },
          paymentStatus: { not: "PAID" },
          OR: [
            { tableNumber: cleanToken },
            ...(rawDigits
              ? [
                  { tableNumber: rawDigits },
                  { tableNumber: `Table ${rawDigits}` },
                  { tableNumber: `table ${rawDigits}` },
                ]
              : []),
          ],
        },
        orderBy: { createdAt: "desc" },
        include: {
          orders: {
            orderBy: { createdAt: "asc" },
          },
          shop: { select: shopSelect },
        },
      });
    }

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    const discount = bill.discountValue && bill.discountType ? {
      type: bill.discountType as "PERCENTAGE" | "FLAT",
      value: bill.discountValue,
      note: bill.discountNote,
    } : null;

    const consolidated = consolidateOrders(bill.orders, bill.shop.taxes, discount);

    const responseData = {
      ...bill,
      consolidated: {
        items: consolidated.items,
        subtotal: consolidated.subtotal,
        discountType: consolidated.discountType,
        discountValue: consolidated.discountValue,
        discountAmount: consolidated.discountAmount,
        taxableSubtotal: consolidated.taxableSubtotal,
        taxBreakdown: consolidated.taxBreakdown,
        grandTotal: consolidated.grandTotal,
      },
    };

    return NextResponse.json(responseData, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    console.error("[Bill API Error]:", error);
    return NextResponse.json({ error: "Failed to load bill" }, { status: 500 });
  }
}
