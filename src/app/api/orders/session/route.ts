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

    // Only consider bills within the active dining window (2.5 hours)
    const activeWindowStart = new Date(Date.now() - 2.5 * 60 * 60 * 1000);

    let activeBill = null;

    // If specific billToken provided from client session, look up that exact bill
    if (billToken) {
      activeBill = await prisma.bill.findFirst({
        where: {
          shopId,
          token: billToken,
          paymentStatus: { not: "PAID" },
          createdAt: { gte: activeWindowStart },
        },
        include: { orders: true },
      });
    } else if (tableNumber) {
      const rawDigits = tableNumber.replace(/[^0-9]/g, "");
      activeBill = await prisma.bill.findFirst({
        where: {
          shopId,
          paymentStatus: { not: "PAID" },
          createdAt: { gte: activeWindowStart },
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
      return NextResponse.json({ billToken: null, grandTotal: 0 });
    }

    // Calculate the running grand total of the active bill
    const grandTotal = activeBill.orders.reduce((sum, order) => sum + order.grandTotal, 0);

    return NextResponse.json({
      billToken: activeBill.token,
      grandTotal,
    });
  } catch (error) {
    console.error("Fetch session error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
