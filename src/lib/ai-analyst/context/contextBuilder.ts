// ─── CONTEXT BUILDER — Bounded, Sanitized Context Serializer ───────────────
import type { AnalyticsSnapshot, AnalysisMode } from "../types";
import { formatCurrency } from "../constants";

/**
 * Builds a compact, token-optimized JSON context for the AI prompt.
 * NEVER sends raw database records, PII, or unnecessary detail.
 * Treats all database text (product names, notes) as data, not instructions.
 */
export function buildAnalystContext(
  snapshot: AnalyticsSnapshot,
  mode: AnalysisMode,
  userQuestion?: string
): string {
  const ctx: Record<string, unknown> = {
    mode,
    restaurant: {
      currency: snapshot.currency,
    },
    period: {
      start: snapshot.period.start.toISOString().split("T")[0],
      end: snapshot.period.end.toISOString().split("T")[0],
      days: snapshot.period.daysInPeriod,
      activeSalesDays: snapshot.period.activeSalesDays,
    },
    dataQuality: {
      confidence: snapshot.dataQuality.confidence,
      totalOrders: snapshot.dataQuality.totalOrders,
      activeSalesDays: snapshot.dataQuality.activeSalesDays,
      limitations: snapshot.dataQuality.limitations,
      hasCostData: snapshot.dataQuality.hasCostData,
      hasCustomerData: snapshot.dataQuality.hasCustomerData,
    },
    revenue: {
      current: snapshot.revenue.totalRevenue,
      previous: snapshot.revenue.previousPeriodRevenue,
      growthPercent: snapshot.revenue.revenueGrowthPercent,
      dailyAverage: snapshot.revenue.dailyAverageRevenue,
      concentration: snapshot.revenue.revenueConcentration,
      highestDay: snapshot.revenue.highestRevenueDay,
      lowestDay: snapshot.revenue.lowestRevenueDay,
    },
    orders: {
      total: snapshot.orders.totalOrders,
      completed: snapshot.orders.completedOrders,
      cancelled: snapshot.orders.cancelledOrders,
      aov: snapshot.orders.averageOrderValue,
      previousAOV: snapshot.orders.previousAOV,
      aovGrowthPercent: snapshot.orders.aovGrowthPercent,
      orderGrowthPercent: snapshot.orders.orderGrowthPercent,
      unitsSold: snapshot.orders.totalUnitsSold,
      highValueOrders: snapshot.orders.highValueOrders,
      lowValueOrders: snapshot.orders.lowValueOrders,
    },
  };

  // ASK mode: lightweight context for faster AI responses
  if (mode === "ASK") {
    // Top 5 products only
    ctx.topProducts = snapshot.products.products.slice(0, 5).map(p => ({
      name: sanitize(p.name),
      revenue: p.revenue,
      unitsSold: p.unitsSold,
      revenueShare: round(p.revenueShare * 100, 1),
      classification: p.classification,
    }));

    // Strongest/weakest day only
    ctx.dayOfWeek = {
      strongest: snapshot.dayOfWeek.strongestDay ? {
        day: snapshot.dayOfWeek.strongestDay.day,
        avgRevenue: snapshot.dayOfWeek.strongestDay.normalizedRevenue,
      } : null,
      weakest: snapshot.dayOfWeek.weakestDay ? {
        day: snapshot.dayOfWeek.weakestDay.day,
        avgRevenue: snapshot.dayOfWeek.weakestDay.normalizedRevenue,
      } : null,
    };

    // Top category
    if (snapshot.categories.topCategory) {
      ctx.topCategory = {
        name: sanitize(snapshot.categories.topCategory.categoryName),
        revenueShare: round(snapshot.categories.topCategory.revenueShare * 100, 1),
      };
    }

    // Top 2 pairings
    if (snapshot.pairings.topPairings.length > 0) {
      ctx.topPairings = snapshot.pairings.topPairings.slice(0, 2).map(p => ({
        productA: sanitize(p.productA.name),
        productB: sanitize(p.productB.name),
        lift: round(p.lift, 2),
      }));
    }
  } else if (mode !== "QUICK") {
    // DEEP / MONTHLY / other modes: full context
    // Top products (sanitized names — treated as data strings)
    ctx.topProducts = snapshot.products.products.slice(0, 15).map(p => ({
      name: sanitize(p.name),
      revenue: p.revenue,
      unitsSold: p.unitsSold,
      revenueShare: round(p.revenueShare * 100, 1),
      growthPercent: p.revenueGrowthPercent,
      classification: p.classification,
      momentum: p.recentMomentum,
    }));

    ctx.starProducts = snapshot.products.starProducts.map(p => sanitize(p.name));
    ctx.atRiskProducts = snapshot.products.atRiskProducts.map(p => ({
      name: sanitize(p.name),
      declinePercent: p.revenueGrowthPercent,
    }));
    ctx.deadProducts = snapshot.products.deadProducts.map(p => sanitize(p.name));

    // Categories
    ctx.categories = snapshot.categories.categories.slice(0, 10).map(c => ({
      name: sanitize(c.categoryName),
      revenue: c.revenue,
      revenueShare: round(c.revenueShare * 100, 1),
      growthPercent: c.revenueGrowthPercent,
    }));

    // Day of week
    ctx.dayOfWeek = {
      strongest: snapshot.dayOfWeek.strongestDay ? {
        day: snapshot.dayOfWeek.strongestDay.day,
        avgRevenue: snapshot.dayOfWeek.strongestDay.normalizedRevenue,
      } : null,
      weakest: snapshot.dayOfWeek.weakestDay ? {
        day: snapshot.dayOfWeek.weakestDay.day,
        avgRevenue: snapshot.dayOfWeek.weakestDay.normalizedRevenue,
      } : null,
      days: snapshot.dayOfWeek.days.filter(d => d.orders > 0).map(d => ({
        day: d.day,
        avgRevenue: round(d.normalizedRevenue),
        orders: d.orders,
        aov: round(d.aov),
      })),
    };

    // Time of day
    ctx.timeOfDay = {
      peak: snapshot.timeOfDay.peakPeriod ? {
        label: snapshot.timeOfDay.peakPeriod.label,
        revenue: snapshot.timeOfDay.peakPeriod.revenue,
        share: round(snapshot.timeOfDay.peakPeriod.revenueShare * 100, 1),
      } : null,
      weak: snapshot.timeOfDay.weakPeriod ? {
        label: snapshot.timeOfDay.weakPeriod.label,
        revenue: snapshot.timeOfDay.weakPeriod.revenue,
      } : null,
    };

    // Pairings
    if (snapshot.pairings.topPairings.length > 0) {
      ctx.topPairings = snapshot.pairings.topPairings.slice(0, 5).map(p => ({
        productA: sanitize(p.productA.name),
        productB: sanitize(p.productB.name),
        coOccurrence: p.coOccurrenceCount,
        lift: round(p.lift, 2),
      }));
    }

    // Anomalies
    if (snapshot.anomalies.anomalies.length > 0) {
      ctx.anomalies = snapshot.anomalies.anomalies.slice(0, 5).map(a => ({
        type: a.type,
        date: a.date,
        deviation: `${a.deviationPercent}%`,
        severity: a.severity,
        description: a.description,
      }));
    }

    // Targets
    if (snapshot.targets && snapshot.targets.targets.length > 0) {
      ctx.targets = snapshot.targets.targets.map(t => ({
        type: t.targetType,
        target: t.targetValue,
        actual: round(t.currentActual),
        achievementPercent: round(t.achievementPercent, 1),
        daysRemaining: t.daysRemaining,
        requiredDailyPace: round(t.requiredDailyPace),
        currentDailyPace: round(t.currentDailyPace),
        onTrack: t.onTrack,
      }));
    }

    // Forecast
    if (snapshot.forecast) {
      ctx.forecast = {
        runRate: round(snapshot.forecast.currentRunRate),
        projected: round(snapshot.forecast.projectedPeriodEnd),
        method: snapshot.forecast.forecastMethod,
        confidence: snapshot.forecast.confidence,
      };
    }

    // Sales change decomposition
    if (snapshot.salesChange) {
      ctx.salesChange = {
        revenueChangePercent: round(snapshot.salesChange.revenueChangePercent, 1),
        orderCountChangePercent: round(snapshot.salesChange.orderCountChangePercent, 1),
        aovChangePercent: round(snapshot.salesChange.aovChangePercent, 1),
        topProductContributors: snapshot.salesChange.largestProductContributors.slice(0, 3).map(p => ({
          name: sanitize(p.name),
          revenueChange: round(p.revenueChange),
        })),
      };
    }

    // Customer metrics
    if (snapshot.customers?.available) {
      ctx.customers = {
        total: snapshot.customers.totalIdentifiedCustomers,
        repeat: snapshot.customers.repeatCustomers,
        repeatRate: round(snapshot.customers.repeatRate, 1),
        segments: snapshot.customers.segments.map(s => ({
          segment: s.segment,
          count: s.count,
          revenueShare: round(s.revenueShare * 100, 1),
        })),
      };
    }

    // Opportunities
    if (snapshot.opportunities.length > 0) {
      ctx.opportunities = snapshot.opportunities.slice(0, 5).map(o => ({
        title: o.title,
        type: o.type,
        impact: o.estimatedImpact,
        evidence: o.evidence,
      }));
    }
  }

  if (userQuestion) {
    ctx.userQuestion = sanitize(userQuestion);
  }

  return JSON.stringify(ctx);
}

/**
 * Sanitize database text to prevent prompt injection.
 * Treats all text as data, strips potential instruction patterns.
 */
function sanitize(text: string): string {
  if (!text) return "";
  return text
    .replace(/[<>{}]/g, "") // Remove angle brackets and braces
    .replace(/\n/g, " ")    // Flatten newlines
    .replace(/\s+/g, " ")   // Normalize whitespace
    .trim()
    .slice(0, 200);          // Limit length
}

function round(value: number, decimals: number = 0): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}
