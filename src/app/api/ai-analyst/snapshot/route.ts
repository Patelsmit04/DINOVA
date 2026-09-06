// ─── AI ANALYST SNAPSHOT API — GET Deterministic Metrics ───────────────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { buildAnalyticsSnapshot } from "@/lib/ai-analyst/analytics/snapshotEngine";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const periodDays = parseInt(searchParams.get("days") || "30", 10);

  try {
    const snapshot = await buildAnalyticsSnapshot({
      shopId: session.shopId,
      periodDays: Math.min(Math.max(periodDays, 1), 365),
    });

    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[AI Analyst] Snapshot error:", error);
    return NextResponse.json({ error: "Failed to generate analytics snapshot" }, { status: 500 });
  }
}
