// ─── RATE LIMITER — Per-Shop Rate Limiting & Deduplication ─────────────────
import { RATE_LIMITS } from "../constants";

interface RateEntry {
  count: number;
  windowStart: number;
}

const shopRateLimits = new Map<string, Map<string, RateEntry>>();

export function checkRateLimit(shopId: string, endpoint: string): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour window

  const limitMap: Record<string, number> = {
    analyze: RATE_LIMITS.maxAnalysesPerHour,
    ask: RATE_LIMITS.maxAskQuestionsPerHour,
    "pricing-simulate": RATE_LIMITS.maxPricingSimsPerHour,
    "monthly-report": RATE_LIMITS.maxMonthlyReportsPerMonth,
  };

  const maxRequests = limitMap[endpoint] || 10;

  if (!shopRateLimits.has(shopId)) {
    shopRateLimits.set(shopId, new Map());
  }

  const shopLimits = shopRateLimits.get(shopId)!;
  const entry = shopLimits.get(endpoint);

  if (!entry || now - entry.windowStart > windowMs) {
    // New window
    shopLimits.set(endpoint, { count: 1, windowStart: now });
    return { allowed: true };
  }

  if (entry.count >= maxRequests) {
    const retryAfterMs = windowMs - (now - entry.windowStart);
    return { allowed: false, retryAfterMs };
  }

  entry.count++;
  return { allowed: true };
}

// ─── CACHE ──────────────────────────────────────────────────────────────────

interface CacheEntry {
  data: string;
  timestamp: number;
}

const analysisCache = new Map<string, CacheEntry>();

export function getCachedAnalysis(key: string): string | null {
  const entry = analysisCache.get(key);
  if (!entry) return null;

  if (Date.now() - entry.timestamp > RATE_LIMITS.cacheTtlMs) {
    analysisCache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCachedAnalysis(key: string, data: string): void {
  // Limit cache size
  if (analysisCache.size > 100) {
    const oldest = Array.from(analysisCache.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp);
    for (let i = 0; i < 20; i++) {
      analysisCache.delete(oldest[i][0]);
    }
  }

  analysisCache.set(key, { data, timestamp: Date.now() });
}

export function buildCacheKey(shopId: string, analysisType: string, periodStart: string, periodEnd: string): string {
  return `${shopId}:${analysisType}:${periodStart}:${periodEnd}`;
}
