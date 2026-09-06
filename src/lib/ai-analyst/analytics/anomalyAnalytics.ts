// ─── ANOMALY ANALYTICS — Deterministic Anomaly Detection ───────────────────
import type { ParsedOrder, Anomaly, AnomalyMetrics, AnomalyType } from "../types";
import { ANOMALY_THRESHOLDS, safeDiv } from "../constants";

export function calculateAnomalyMetrics(orders: ParsedOrder[]): AnomalyMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  const anomalies: Anomaly[] = [];

  // Daily aggregation
  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  for (const o of completed) {
    const d = o.createdAt.toISOString().split("T")[0];
    const existing = dailyMap.get(d) || { revenue: 0, orders: 0 };
    existing.revenue += o.grandTotal;
    existing.orders += 1;
    dailyMap.set(d, existing);
  }

  const dailyEntries = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]));

  if (dailyEntries.length < ANOMALY_THRESHOLDS.minDataPoints) {
    return { anomalies: [], hasRevenueAnomaly: false, hasOrderAnomaly: false, hasProductAnomaly: false };
  }

  // Revenue anomalies
  const revenueValues = dailyEntries.map(([, d]) => d.revenue);
  const revenueAnomalies = detectAnomaliesInSeries(
    dailyEntries.map(([date]) => date),
    revenueValues,
    "revenue"
  );
  anomalies.push(...revenueAnomalies);

  // Order count anomalies
  const orderValues = dailyEntries.map(([, d]) => d.orders);
  const orderAnomalies = detectAnomaliesInSeries(
    dailyEntries.map(([date]) => date),
    orderValues,
    "orders"
  );
  anomalies.push(...orderAnomalies);

  // AOV anomalies
  const aovValues = dailyEntries.map(([, d]) => safeDiv(d.revenue, d.orders));
  const aovAnomalies = detectAnomaliesInSeries(
    dailyEntries.map(([date]) => date),
    aovValues,
    "aov"
  );
  anomalies.push(...aovAnomalies);

  // Product-level anomalies (top products)
  const productDailyMap = new Map<string, Map<string, number>>();
  for (const o of completed) {
    const d = o.createdAt.toISOString().split("T")[0];
    for (const item of o.items) {
      const name = item.name;
      if (!productDailyMap.has(name)) productDailyMap.set(name, new Map());
      const dMap = productDailyMap.get(name)!;
      dMap.set(d, (dMap.get(d) || 0) + item.price * item.quantity);
    }
  }

  // Only check top products (by total revenue) for anomalies
  const productTotals = Array.from(productDailyMap.entries())
    .map(([name, dMap]) => ({
      name,
      total: Array.from(dMap.values()).reduce((s, v) => s + v, 0),
      dMap,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  for (const prod of productTotals) {
    const dates = dailyEntries.map(([d]) => d);
    const values = dates.map(d => prod.dMap.get(d) || 0);
    if (values.filter(v => v > 0).length < ANOMALY_THRESHOLDS.minDataPoints) continue;

    const prodAnomalies = detectAnomaliesInSeries(dates, values, `product:${prod.name}`);
    anomalies.push(...prodAnomalies);
  }

  return {
    anomalies,
    hasRevenueAnomaly: anomalies.some(a => a.type.includes("REVENUE")),
    hasOrderAnomaly: anomalies.some(a => a.type.includes("ORDER")),
    hasProductAnomaly: anomalies.some(a => a.type.includes("PRODUCT")),
  };
}

function detectAnomaliesInSeries(
  dates: string[],
  values: number[],
  metric: string
): Anomaly[] {
  const anomalies: Anomaly[] = [];
  if (values.length < ANOMALY_THRESHOLDS.minDataPoints) return anomalies;

  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev === 0) return anomalies; // no variation

  for (let i = 0; i < values.length; i++) {
    const zScore = (values[i] - mean) / stdDev;
    const deviationPercent = safeDiv((values[i] - mean), mean) * 100;

    if (Math.abs(zScore) >= ANOMALY_THRESHOLDS.zScoreThreshold ||
        Math.abs(deviationPercent) >= ANOMALY_THRESHOLDS.percentageDeviation) {

      const isSpike = values[i] > mean;
      let type: AnomalyType;
      if (metric === "revenue") type = isSpike ? "REVENUE_SPIKE" : "REVENUE_DROP";
      else if (metric === "orders") type = isSpike ? "ORDER_SPIKE" : "ORDER_DROP";
      else if (metric === "aov") type = isSpike ? "AOV_SPIKE" : "AOV_DROP";
      else type = isSpike ? "PRODUCT_SPIKE" : "PRODUCT_DROP";

      const severity = Math.abs(zScore) >= 3 ? "HIGH" : Math.abs(zScore) >= 2.5 ? "MEDIUM" : "LOW";

      anomalies.push({
        id: `anomaly-${metric}-${dates[i]}`,
        type,
        metric,
        date: dates[i],
        observedValue: values[i],
        baselineValue: mean,
        deviationPercent: Math.round(deviationPercent * 10) / 10,
        severity,
        description: `${metric} on ${dates[i]} was ${Math.abs(Math.round(deviationPercent))}% ${isSpike ? "above" : "below"} the baseline average.`,
      });
    }
  }

  return anomalies;
}
