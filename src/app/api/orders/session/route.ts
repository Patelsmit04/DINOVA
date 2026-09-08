import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shopId");
    const tableNumber = searchParams.get("tableNumber");
    const billToken = searchParams.get("billToken");

    if (!shopId) {
      return NextResponse.json({ error: "Missing shopId" }, { status: 400 });
    }

    let activeBill = null;
    const twoAndHalfHoursAgo = new Date(Date.now() - 2.5 * 60 * 60 * 1000);

    // 1. If exact billToken provided from client session, fetch that bill directly
    if (billToken) {
      activeBill = await prisma.bill.findFirst({
        where: {
          shopId,
          token: billToken,
        },
        include: { orders: true },
      });
    } else if (tableNumber) {
      // 2. Otherwise look up the latest open bill for this table within 2.5 hr window
      const rawDigits = String(tableNumber).replace(/[^0-9]/g, "");
      activeBill = await prisma.bill.findFirst({
        where: {
          shopId,
          paymentStatus: { not: "PAID" },
          createdAt: { gte: twoAndHalfHoursAgo },
          OR: [
            { tableNumber: tableNumber },
            ...(rawDigits ? [{ tableNumber: rawDigits }, { tableNumber: `Table ${rawDigits}` }, { tableNumber: `table ${rawDigits}` }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
        include: { orders: true },
      });
    }

    if (!activeBill) {
      return NextResponse.json({ billToken: null, grandTotal: 0, isPaid: false, orders: [] });
    }

    const isPaid = activeBill.paymentStatus === "PAID";
    const grandTotal = activeBill.orders.reduce((sum, order) => sum + order.grandTotal, 0);

    return NextResponse.json(
      {
        billToken: activeBill.token,
        billNumber: activeBill.billNumber,
        grandTotal,
        paymentStatus: activeBill.paymentStatus,
        isPaid,
        orderCount: activeBill.orders.length,
        orders: activeBill.orders.map((o) => ({
          token: o.trackingToken,
          billToken: activeBill.token,
          orderNumber: o.orderNumber,
          date: o.createdAt,
          items: JSON.parse(o.items || "[]"),
          grandTotal: o.grandTotal,
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (error) {
    console.error("Fetch session error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
