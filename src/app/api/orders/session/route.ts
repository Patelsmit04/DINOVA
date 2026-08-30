import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get("shopId");
    const tableNumber = searchParams.get("tableNumber");

    if (!shopId || !tableNumber) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const rawDigits = tableNumber.replace(/[^0-9]/g, "");

    // Find the most recent UNPAID bill for this table (matching raw number or formatted string)
    const activeBill = await prisma.bill.findFirst({
      where: {
        shopId,
        paymentStatus: {
          not: "PAID",
        },
        OR: [
          { tableNumber: tableNumber },
          ...(rawDigits ? [{ tableNumber: rawDigits }, { tableNumber: `Table ${rawDigits}` }, { tableNumber: `table ${rawDigits}` }] : []),
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        orders: true,
      },
    });

    if (!activeBill) {
      // If there is no active bill, or the bill was PAID, return null billToken
      // This tells the frontend to wipe the table session.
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
