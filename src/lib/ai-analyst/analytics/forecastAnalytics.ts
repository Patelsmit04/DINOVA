// ─── FORECAST ANALYTICS — Run-Rate & Forecasting ───────────────────────────
import type { ParsedOrder, ForecastMetrics, DataConfidence } from "../types";
import { safeDiv, DATA_SUFFICIENCY } from "../constants";

export function calculateForecastMetrics(
  orders: ParsedOrder[],
  periodStart: Date,
  periodEnd: Date,
  targetValue: number | null
): ForecastMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));
  const now = new Date();

  const totalDays = Math.max(1, Math.ceil((periodEnd.getTime() - periodStart.getTime()) / 86400000));
  const daysElapsed = Math.max(1, Math.ceil(
    (Math.min(now.getTime(), periodEnd.getTime()) - periodStart.getTime()) / 86400000
  ));

  const totalRevenue = completed.reduce((s, o) => s + o.grandTotal, 0);

  // Simple run-rate
  const currentRunRate = safeDiv(totalRevenue, daysElapsed);
  const projectedPeriodEnd = currentRunRate * totalDays;

  // Confidence based on data depth
  const activeSalesDays = new Set(
    completed.map(o => o.createdAt.toISOString().split("T")[0])
  ).size;

  let confidence: DataConfidence = "INSUFFICIENT";
  const limitations: string[] = [];

  if (completed.length >= DATA_SUFFICIENCY.HIGH_CONFIDENCE.minOrders && activeSalesDays >= DATA_SUFFICIENCY.HIGH_CONFIDENCE.minDays) {
    confidence = "HIGH_CONFIDENCE";
  } else if (completed.length >= DATA_SUFFICIENCY.STRONG.minOrders && activeSalesDays >= DATA_SUFFICIENCY.STRONG.minDays) {
    confidence = "STRONG";
  } else if (completed.length >= DATA_SUFFICIENCY.USABLE.minOrders && activeSalesDays >= DATA_SUFFICIENCY.USABLE.minDays) {
    confidence = "USABLE";
  } else if (completed.length >= DATA_SUFFICIENCY.LIMITED.minOrders) {
    confidence = "LIMITED";
    limitations.push("Limited historical data. Forecast reliability is low.");
  } else {
    confidence = "INSUFFICIENT";
    limitations.push("Insufficient data for reliable forecasting.");
  }

  // Weighted moving average for more advanced forecasting (if sufficient data)
  let forecastMethod = "simple_run_rate";
  let adjustedProjection = projectedPeriodEnd;

  if (activeSalesDays >= 7) {
    // Use exponential weighted moving average on daily revenue
    const dailyMap = new Map<string, number>();
    for (const o of completed) {
      const d = o.createdAt.toISOString().split("T")[0];
      dailyMap.set(d, (dailyMap.get(d) || 0) + o.grandTotal);
    }

    const dailyValues = Array.from(dailyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);

    if (dailyValues.length >= 5) {
      const alpha = 0.3; // smoothing factor
      let ema = dailyValues[0];
      for (let i = 1; i < dailyValues.length; i++) {
        ema = alpha * dailyValues[i] + (1 - alpha) * ema;
      }

      const daysRemaining = Math.max(0, totalDays - daysElapsed);
      adjustedProjection = totalRevenue + ema * daysRemaining;
      forecastMethod = "exponential_smoothing";
    }
  }

  if (daysElapsed < 3) {
    limitations.push("Very few days have elapsed. Forecast is highly uncertain.");
  }

  const targetAttainmentProjection = targetValue
    ? safeDiv(adjustedProjection, targetValue) * 100
    : null;

  const requiredPace = targetValue
    ? (() => {
        const daysRemaining = Math.max(1, totalDays - daysElapsed);
        const remaining = Math.max(0, targetValue - totalRevenue);
        return safeDiv(remaining, daysRemaining);
      })()
    : null;

  return {
    currentRunRate,
    projectedPeriodEnd: adjustedProjection,
    targetAttainmentProjection,
    requiredPace,
    forecastMethod,
    historicalWindowDays: activeSalesDays,
    confidence,
    limitations,
  };
}
