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

    const cleanToken = token.trim();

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

    let bill = await prisma.bill.findFirst({
      where: {
        OR: [
          { token: cleanToken },
          { id: cleanToken },
          { billNumber: cleanToken },
          { orders: { some: { OR: [{ id: cleanToken }, { trackingToken: cleanToken }] } } },
        ],
      },
      include: {
        orders: true,
        shop: { select: shopSelect },
      },
    });

    // Fallback: If not found directly on Bill, check if cleanToken matches an existing Order
    if (!bill) {
      const orderNum = parseInt(cleanToken);
      const matchingOrder = await prisma.order.findFirst({
        where: {
          OR: [
            { id: cleanToken },
            { trackingToken: cleanToken },
            ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
          ],
        },
      });

      if (matchingOrder) {
        if (matchingOrder.billId) {
          bill = await prisma.bill.findUnique({
            where: { id: matchingOrder.billId },
            include: {
              orders: true,
              shop: { select: shopSelect },
            },
          });
        } else {
          // On-demand create a bill for this lone order so preview bill always succeeds
          const newBill = await prisma.bill.create({
            data: {
              shopId: matchingOrder.shopId,
              billNumber: `B-${matchingOrder.orderNumber}`,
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
              orders: true,
              shop: { select: shopSelect },
            },
          });
        }
      }
    }

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    const consolidated = consolidateOrders(bill.orders, bill.shop.taxes);

    const responseData = {
      ...bill,
      consolidated: {
        items: consolidated.items,
        subtotal: consolidated.subtotal,
        taxBreakdown: consolidated.taxBreakdown,
        grandTotal: consolidated.grandTotal,
      },
    };

    return NextResponse.json(responseData, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("[Bill API Error]:", error);
    return NextResponse.json({ error: "Failed to load bill" }, { status: 500 });
  }
}
