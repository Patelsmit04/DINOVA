import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyDevAccess } from "@/lib/dev-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const isAllowed = await verifyDevAccess();
  if (!isAllowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [shops, orders, subscriptions, billing, shopRevenues] = await Promise.all([
    prisma.shop.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        subscription: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        shopId: true,
        orderNumber: true,
        grandTotal: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.subscription.findMany(),
    prisma.billingHistory.findMany(),
    prisma.order.groupBy({
      by: ["shopId"],
      where: {
        status: { not: "CANCELLED" },
      },
      _sum: {
        grandTotal: true,
      },
    }),
  ]);

  const now = Date.now();
  const activeShops = shops.filter((shop) => !shop.isSuspended).length;
  const inactiveShops = shops.length - activeShops;

  const last30DaysSignups = shops.filter(
    (shop) => now - new Date(shop.createdAt).getTime() < 30 * 24 * 60 * 60 * 1000
  ).length;

  const totalRevenue = billing
    .filter((entry) => entry.status === "PAID")
    .reduce((sum, entry) => sum + entry.amount, 0);

  const revenueMap = new Map(
    shopRevenues.map((r) => [r.shopId, r._sum.grandTotal ?? 0])
  );

  const shopsWithRevenue = shops.map((shop) => ({
    ...shop,
    totalRevenue: revenueMap.get(shop.id) ?? 0,
  }));

  return NextResponse.json({
    totals: {
      shops: shops.length,
      activeShops,
      inactiveShops,
      orders: orders.length,
      totalRevenue,
      subscriptions: subscriptions.length,
      last30DaysSignups,
    },
    shops: shopsWithRevenue,
    orders,
  });
}
