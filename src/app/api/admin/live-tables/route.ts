import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const shop = await prisma.shop.findUnique({
      where: { id: session.shopId },
      select: { numberOfTables: true },
    });

    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeBills = await prisma.bill.findMany({
      where: {
        shopId: session.shopId,
        paymentStatus: {
          not: "PAID",
        },
        tableNumber: {
          not: null,
        },
        createdAt: {
          gte: oneDayAgo,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        orders: true,
      },
    });

    // Deduplicate by normalized table number (keep the latest active bill per table)
    const tableMap = new Map<string, typeof activeBills[0]>();
    for (const bill of activeBills) {
      const raw = (bill.tableNumber || "").replace(/[^0-9]/g, "") || bill.tableNumber || "";
      if (!tableMap.has(raw)) {
        tableMap.set(raw, bill);
      }
    }
    const uniqueBills = Array.from(tableMap.values());

    return NextResponse.json({
      numberOfTables: shop.numberOfTables,
      activeBills: uniqueBills.map((bill) => ({
        id: bill.id,
        token: bill.token,
        tableNumber: bill.tableNumber,
        grandTotal: bill.orders.reduce((sum, order) => sum + order.grandTotal, 0),
        itemCount: bill.orders.reduce((sum, order) => {
          const items = JSON.parse(order.items || "[]");
          return sum + items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
        }, 0),
        createdAt: bill.createdAt,
        paymentStatus: bill.paymentStatus,
        paymentMethod: bill.paymentMethod,
        orders: bill.orders,
      })),
    });
  } catch (error) {
    console.error("Live tables API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
