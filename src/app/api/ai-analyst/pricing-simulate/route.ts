// ─── AI ANALYST PRICING SIMULATE — POST Scenario Analysis ─────────────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculatePricingScenarios } from "@/lib/ai-analyst/analytics/pricingAnalytics";
import { checkRateLimit } from "@/lib/ai-analyst/gateway/rateLimiter";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateCheck = checkRateLimit(session.shopId, "pricing-simulate");
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again later." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const scenarios = body.scenarios as { productId: string; proposedPrice: number }[] | undefined;

    const [orders, products] = await Promise.all([
      prisma.order.findMany({
        where: { shopId: session.shopId, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } },
      }),
      prisma.product.findMany({
        where: { shopId: session.shopId },
        select: { id: true, name: true, price: true },
      }),
    ]);

    // Parse orders
    const parsedOrders = orders.map(o => {
      let items: any[] = [];
      try { items = JSON.parse(o.items || "[]"); } catch {}
      return {
        id: o.id, orderNumber: o.orderNumber, tableNumber: o.tableNumber,
        customerName: o.customerName, customerPhone: o.customerPhone,
        items, subtotal: o.subtotal, grandTotal: o.grandTotal,
        status: o.status, createdAt: new Date(o.createdAt), billId: o.billId,
      };
    });

    const result = calculatePricingScenarios(parsedOrders, products, scenarios);

    // Save simulation
    if (scenarios && scenarios.length > 0) {
      for (const sc of result.scenarios.slice(0, 5)) {
        try {
          await prisma.pricingSimulation.create({
            data: {
              shopId: session.shopId,
              productId: sc.productId,
              productName: sc.productName,
              currentPrice: sc.currentPrice,
              proposedPrice: sc.proposedPrice,
              changePercent: sc.changePercent,
              expectedRevenue: sc.estimatedNewRevenue,
            },
          });
        } catch {}
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[AI Analyst] Pricing simulate error:", error);
    return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
  }
}
