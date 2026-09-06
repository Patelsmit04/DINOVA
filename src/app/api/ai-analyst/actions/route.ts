// ─── AI ANALYST ACTIONS API — Recommendation Tracking ─────────────────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const recommendations = await prisma.recommendation.findMany({
    where: { shopId: session.shopId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      outcomes: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return NextResponse.json(recommendations);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { action } = body;

    // Update recommendation status
    if (action === "updateStatus" && body.id && body.status) {
      const validStatuses = ["NEW", "VIEWED", "ACCEPTED", "REJECTED", "IN_PROGRESS", "COMPLETED", "SKIPPED"];
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }

      const updated = await prisma.recommendation.updateMany({
        where: { id: body.id, shopId: session.shopId },
        data: { status: body.status },
      });
      return NextResponse.json({ updated: updated.count });
    }

    // Record outcome
    if (action === "recordOutcome" && body.recommendationId) {
      const rec = await prisma.recommendation.findFirst({
        where: { id: body.recommendationId, shopId: session.shopId },
      });
      if (!rec) return NextResponse.json({ error: "Recommendation not found" }, { status: 404 });

      const outcome = await prisma.recommendationOutcome.create({
        data: {
          recommendationId: body.recommendationId,
          executedAt: body.executedAt ? new Date(body.executedAt) : new Date(),
          measurementStart: body.measurementStart ? new Date(body.measurementStart) : null,
          measurementEnd: body.measurementEnd ? new Date(body.measurementEnd) : null,
          baselineMetric: body.baselineMetric ? JSON.stringify(body.baselineMetric) : null,
          resultMetric: body.resultMetric ? JSON.stringify(body.resultMetric) : null,
          outcome: body.outcome || null,
          notes: body.notes || null,
        },
      });

      // Update recommendation status to COMPLETED
      await prisma.recommendation.update({
        where: { id: body.recommendationId },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json(outcome, { status: 201 });
    }

    // Create new recommendation (from AI analysis)
    if (action === "create") {
      const rec = await prisma.recommendation.create({
        data: {
          shopId: session.shopId,
          analysisId: body.analysisId || null,
          type: body.type || "PRODUCT",
          title: body.title,
          reason: body.reason,
          evidence: JSON.stringify(body.evidence || {}),
          expectedObjective: body.expectedObjective || null,
          priority: body.priority || "MEDIUM",
          effort: body.effort || "MEDIUM",
        },
      });
      return NextResponse.json(rec, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("[AI Analyst] Actions error:", error);
    return NextResponse.json({ error: "Failed to manage action" }, { status: 500 });
  }
}
