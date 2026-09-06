// ─── AI ANALYST ANALYZE API — POST AI-Powered Analysis ────────────────────
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { runAnalysis } from "@/lib/ai-analyst/services/analystService";
import type { AnalysisMode } from "@/lib/ai-analyst/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    const mode = (body.mode || "DEEP") as AnalysisMode;
    const periodDays = Math.min(Math.max(parseInt(body.periodDays || "30", 10), 1), 365);

    const result = await runAnalysis(session.shopId, mode, periodDays);

    return NextResponse.json({
      snapshot: result.snapshot,
      aiResponse: result.aiResponse,
      meta: {
        provider: result.provider,
        model: result.model,
        cached: result.cached,
        fallbackUsed: result.fallbackUsed,
        latencyMs: result.latencyMs,
        analyticsVersion: result.snapshot.analyticsVersion,
      },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[AI Analyst] Analyze error:", error);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
