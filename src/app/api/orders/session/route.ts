import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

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
      // 2. Otherwise look up the latest open bill for this table
      const rawDigits = String(tableNumber).replace(/[^0-9]/g, "");
      activeBill = await prisma.bill.findFirst({
        where: {
          shopId,
          paymentStatus: { not: "PAID" },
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
      return NextResponse.json({ billToken: null, grandTotal: 0, isPaid: false });
    }

    const isPaid = activeBill.paymentStatus === "PAID";
    const grandTotal = activeBill.orders.reduce((sum, order) => sum + order.grandTotal, 0);

    return NextResponse.json({
      billToken: activeBill.token,
      billNumber: activeBill.billNumber,
      grandTotal,
      paymentStatus: activeBill.paymentStatus,
      isPaid,
      orderCount: activeBill.orders.length,
    });
  } catch (error) {
    console.error("Fetch session error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
