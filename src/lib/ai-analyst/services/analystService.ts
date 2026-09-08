// ─── ANALYST SERVICE — Core Orchestrator ───────────────────────────────────
import { prisma } from "@/lib/db";
import type { AnalysisMode, AIAnalystResponse, AnalyticsSnapshot } from "../types";
import { ANALYTICS_VERSION, AI_CONFIG } from "../constants";
import { buildAnalyticsSnapshot } from "../analytics/snapshotEngine";
import { getAIOrchestrator } from "../gateway/fallbackOrchestrator";
import { getSystemPrompt, getAskModePrompt } from "../context/systemPrompt";
import { buildAnalystContext } from "../context/contextBuilder";
import { validateAIResponse, getRepairPrompt, getSafeFallbackResponse } from "../context/schemaValidator";
import { checkRateLimit, getCachedAnalysis, setCachedAnalysis, buildCacheKey } from "../gateway/rateLimiter";

export interface AnalystResult {
  snapshot: AnalyticsSnapshot;
  aiResponse: AIAnalystResponse;
  provider: string;
  model: string;
  cached: boolean;
  fallbackUsed: boolean;
  latencyMs: number;
  errors: string[];
}

export async function runAnalysis(
  shopId: string,
  mode: AnalysisMode = "DEEP",
  periodDays: number = 30,
  userQuestion?: string
): Promise<AnalystResult> {
  const startTime = Date.now();

  // Step 1: Rate limit check
  const endpoint = mode === "ASK" ? "ask" : "analyze";
  const rateCheck = checkRateLimit(shopId, endpoint);
  if (!rateCheck.allowed) {
    const snapshot = await buildAnalyticsSnapshot({ shopId, periodDays });
    return {
      snapshot,
      aiResponse: {
        ...getSafeFallbackResponse(),
        executiveSummary: `Rate limit reached. Please wait ${Math.ceil((rateCheck.retryAfterMs || 0) / 60000)} minutes before requesting another analysis.`,
        limitations: ["Rate limit reached. Deterministic analytics are still available."],
      },
      provider: "rate_limited",
      model: "",
      cached: false,
      fallbackUsed: false,
      latencyMs: Date.now() - startTime,
      errors: ["Rate limit exceeded"],
    };
  }

  // Step 2: Build deterministic snapshot
  const snapshot = await buildAnalyticsSnapshot({ shopId, periodDays });

  // Step 3: Check cache (not for ASK mode)
  if (mode !== "ASK") {
    const cacheKey = buildCacheKey(
      shopId,
      mode,
      snapshot.period.start.toISOString().split("T")[0],
      snapshot.period.end.toISOString().split("T")[0]
    );
    const cached = getCachedAnalysis(cacheKey);
    if (cached) {
      const { response } = validateAIResponse(cached);
      if (response.executiveSummary && response.executiveSummary !== "Analysis completed.") {
        return {
          snapshot,
          aiResponse: response,
          provider: "cache",
          model: "",
          cached: true,
          fallbackUsed: false,
          latencyMs: Date.now() - startTime,
          errors: [],
        };
      }
    }
  }

  // Step 4: Build AI context
  const context = buildAnalystContext(snapshot, mode, userQuestion);
  const systemPrompt = mode === "ASK" ? getAskModePrompt() : getSystemPrompt();

  const userPrompt = mode === "ASK" && userQuestion
    ? `ANALYTICS CONTEXT:\n${context}\n\nUSER QUESTION:\n${userQuestion}\n\nAnswer this restaurant owner's question with a deep, structured JSON response including 'answer', 'observations', and 'actionChecklist'. Return ONLY raw JSON without code fences.`
    : `ANALYTICS CONTEXT:\n${context}\n\nAnalyze this restaurant's performance data. Provide a thorough executiveSummary (3-5 sentences), key observations, growth strategies with tactical action steps, opportunities, and action checklist.\n\nReturn ONLY a raw JSON object following the required schema without code fences or backticks.`;

  // Step 5: Call AI via orchestrator (mode-specific token limits for speed)
  const isAskMode = mode === "ASK";
  const orchestrator = getAIOrchestrator();
  let aiResult;
  try {
    aiResult = await orchestrator.generate({
      systemPrompt,
      userPrompt,
      responseFormat: "json",
      maxTokens: isAskMode ? AI_CONFIG.askMaxTokens : AI_CONFIG.maxTokens,
      temperature: isAskMode ? AI_CONFIG.askTemperature : AI_CONFIG.temperature,
    });
  } catch (error) {
    // Total AI failure
    return {
      snapshot,
      aiResponse: getSafeFallbackResponse(),
      provider: "deterministic_fallback",
      model: "",
      cached: false,
      fallbackUsed: true,
      latencyMs: Date.now() - startTime,
      errors: [(error as Error).message],
    };
  }

  // Step 6: Validate AI output
  const validation = validateAIResponse(aiResult.content);
  let aiResponse = validation.response;
  let repaired = validation.repaired;
  const valid = validation.valid;

  // Step 7: If validation failed, try repair
  if (!valid && !repaired) {
    try {
      const repairResult = await orchestrator.generate({
        systemPrompt,
        userPrompt: getRepairPrompt(aiResult.content),
        responseFormat: "json",
      });
      const repairValidation = validateAIResponse(repairResult.content);
      if (repairValidation.valid) {
        aiResponse = repairValidation.response;
        repaired = true;
      }
    } catch {
      // Repair failed, use fallback
    }
  }

  // Step 8: Cache result (not ASK mode, only if quality output)
  if (mode !== "ASK" && valid && aiResponse.executiveSummary !== "Analysis completed.") {
    const cacheKey = buildCacheKey(
      shopId,
      mode,
      snapshot.period.start.toISOString().split("T")[0],
      snapshot.period.end.toISOString().split("T")[0]
    );
    setCachedAnalysis(cacheKey, JSON.stringify(aiResponse));
  }

  // Step 9: Record AI usage
  try {
    await prisma.aIUsage.create({
      data: {
        shopId,
        provider: aiResult.provider,
        model: aiResult.model,
        endpoint,
        tokensSent: aiResult.tokensSent,
        tokensReceived: aiResult.tokensReceived,
        latencyMs: aiResult.latencyMs,
        success: valid || repaired,
        cacheHit: false,
      },
    });
  } catch {
    // Non-critical — don't fail the request
  }

  // Step 10: Store analysis (for non-ASK modes)
  if (mode !== "ASK") {
    try {
      await prisma.aIAnalysis.create({
        data: {
          shopId,
          analysisType: mode,
          periodStart: snapshot.period.start,
          periodEnd: snapshot.period.end,
          analyticsVersion: ANALYTICS_VERSION,
          provider: aiResult.provider,
          model: aiResult.model,
          structuredResult: JSON.stringify(aiResponse),
          tokenUsage: (aiResult.tokensSent || 0) + (aiResult.tokensReceived || 0),
          latencyMs: aiResult.latencyMs,
        },
      });
    } catch {
      // Non-critical
    }
  }

  return {
    snapshot,
    aiResponse,
    provider: aiResult.provider,
    model: aiResult.model,
    cached: false,
    fallbackUsed: aiResult.fallbackUsed,
    latencyMs: Date.now() - startTime,
    errors: aiResult.errors,
  };
}
