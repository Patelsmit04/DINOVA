import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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
        orders: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    // Also fetch any live orders on tables within last 24h
    const activeOrders = await prisma.order.findMany({
      where: {
        shopId: session.shopId,
        tableNumber: { not: null },
        status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED"] },
        createdAt: { gte: oneDayAgo },
      },
      orderBy: { createdAt: "desc" },
    });

    // Deduplicate by normalized table number (keep the latest active bill per table)
    const tableMap = new Map<string, any>();
    for (const bill of activeBills) {
      // Exclude bill if all of its orders were cancelled
      const hasNonCancelledOrders = bill.orders.length === 0 || bill.orders.some((o) => o.status !== "CANCELLED");
      if (!hasNonCancelledOrders) continue;

      const raw = (bill.tableNumber || "").replace(/[^0-9]/g, "") || bill.tableNumber || "";
      if (!tableMap.has(raw)) {
        tableMap.set(raw, {
          id: bill.id,
          token: bill.token,
          tableNumber: bill.tableNumber,
          grandTotal: bill.orders.reduce((sum, order) => sum + (order.status !== "CANCELLED" ? order.grandTotal : 0), 0),
          itemCount: bill.orders.reduce((sum, order) => {
            if (order.status === "CANCELLED") return sum;
            const items = JSON.parse(order.items || "[]");
            return sum + items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
          }, 0),
          createdAt: bill.createdAt,
          paymentStatus: bill.paymentStatus,
          paymentMethod: bill.paymentMethod,
          orders: bill.orders,
        });
      }
    }

    // Ensure any active orders on tables that might not be attached to an open bill also occupy the table
    for (const order of activeOrders) {
      const raw = (order.tableNumber || "").replace(/[^0-9]/g, "") || order.tableNumber || "";
      if (!tableMap.has(raw)) {
        const items = JSON.parse(order.items || "[]");
        const itemCount = items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
        tableMap.set(raw, {
          id: order.id,
          token: order.trackingToken || order.id,
          tableNumber: order.tableNumber,
          grandTotal: order.grandTotal,
          itemCount,
          createdAt: order.createdAt,
          paymentStatus: "UNPAID",
          paymentMethod: null,
          orders: [order],
        });
      }
    }

    const uniqueBills = Array.from(tableMap.values());

    return NextResponse.json(
      {
        numberOfTables: shop.numberOfTables,
        activeBills: uniqueBills,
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
    console.error("Live tables API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
