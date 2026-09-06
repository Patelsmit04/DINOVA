// ─── AI ANALYST MONTHLY REPORT — GET/POST Monthly Growth Report ───────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runAnalysis } from "@/lib/ai-analyst/services/analystService";
import { checkRateLimit } from "@/lib/ai-analyst/gateway/rateLimiter";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Get historical reports
  const reports = await prisma.monthlyReport.findMany({
    where: { shopId: session.shopId },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      periodMonth: true,
      periodYear: true,
      status: true,
      createdAt: true,
      analyticsVersion: true,
      provider: true,
    },
  });

  return NextResponse.json(reports);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateCheck = checkRateLimit(session.shopId, "monthly-report");
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: "Monthly report limit reached." }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const now = new Date();
    const month = body.month || now.getMonth() + 1;
    const year = body.year || now.getFullYear();

    // Check if report already exists
    const existing = await prisma.monthlyReport.findUnique({
      where: { shopId_periodMonth_periodYear: { shopId: session.shopId, periodMonth: month, periodYear: year } },
    });

    if (existing) {
      return NextResponse.json({
        report: JSON.parse(existing.reportData),
        meta: { id: existing.id, cached: true },
      });
    }

    // Generate report using the analyst service
    const result = await runAnalysis(session.shopId, "MONTHLY_REPORT", 30);

    const reportData = {
      period: { month, year, label: `${new Date(year, month - 1).toLocaleString("en-IN", { month: "long" })} ${year}` },
      executiveSummary: result.aiResponse.executiveSummary,
      revenuePerformance: result.snapshot.revenue,
      orderPerformance: result.snapshot.orders,
      targetAchievement: result.snapshot.targets?.targets || null,
      forecast: result.snapshot.forecast,
      productWinners: result.snapshot.products.starProducts.concat(result.snapshot.products.revenueDrivers).slice(0, 5),
      productRisks: result.snapshot.products.atRiskProducts.concat(result.snapshot.products.deadProducts).slice(0, 5),
      categoryTrends: result.snapshot.categories.categories,
      customerTrends: result.snapshot.customers,
      pairingOpportunities: result.snapshot.pairings.topPairings.slice(0, 5),
      anomalies: result.snapshot.anomalies.anomalies.slice(0, 5),
      topGrowthOpportunities: result.snapshot.opportunities.slice(0, 5),
      recommendedStrategy: result.aiResponse.strategies,
      actionChecklist: result.aiResponse.actionChecklist,
      dataLimitations: result.snapshot.dataQuality.limitations,
      confidenceLevel: result.snapshot.dataQuality.confidence,
      observations: result.aiResponse.observations,
      limitations: result.aiResponse.limitations,
    };

    // Store the report
    const savedReport = await prisma.monthlyReport.create({
      data: {
        shopId: session.shopId,
        periodMonth: month,
        periodYear: year,
        provider: result.provider,
        model: result.model,
        reportData: JSON.stringify(reportData),
      },
    });

    return NextResponse.json({
      report: reportData,
      meta: { id: savedReport.id, cached: false, provider: result.provider, latencyMs: result.latencyMs },
    });
  } catch (error) {
    console.error("[AI Analyst] Monthly report error:", error);
    return NextResponse.json({ error: "Report generation failed" }, { status: 500 });
  }
}
