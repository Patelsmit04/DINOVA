// ─── AI ANALYST TARGETS API — GET/POST Growth Targets ─────────────────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const targets = await prisma.growthTarget.findMany({
    where: { shopId: session.shopId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(targets);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { targetType, targetValue, periodStart, periodEnd, action } = body;

    // Handle status update
    if (action === "update" && body.id) {
      const updated = await prisma.growthTarget.updateMany({
        where: { id: body.id, shopId: session.shopId },
        data: { status: body.status },
      });
      return NextResponse.json({ updated: updated.count });
    }

    // Create new target
    if (!targetType || !targetValue || !periodStart || !periodEnd) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const target = await prisma.growthTarget.create({
      data: {
        shopId: session.shopId,
        targetType,
        targetValue: parseFloat(targetValue),
        periodStart: new Date(periodStart),
        periodEnd: new Date(periodEnd),
      },
    });

    return NextResponse.json(target, { status: 201 });
  } catch (error) {
    console.error("[AI Analyst] Targets error:", error);
    return NextResponse.json({ error: "Failed to manage target" }, { status: 500 });
  }
}
