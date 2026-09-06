// ─── DAY & TIME ANALYTICS — Day-of-Week and Time-of-Day Intelligence ───────
import type {
  ParsedOrder,
  DayOfWeekMetric,
  DayOfWeekMetrics,
  TimeBucketMetric,
  TimeOfDayMetrics,
} from "../types";
import { DAY_NAMES, TIME_BUCKETS, safeDiv } from "../constants";

// ─── DAY-OF-WEEK ────────────────────────────────────────────────────────────

export function calculateDayOfWeekMetrics(
  orders: ParsedOrder[],
  period: { start: Date; end: Date }
): DayOfWeekMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  // Count occurrences of each day in the period
  const dayOccurrences = new Array(7).fill(0);
  const cursor = new Date(period.start);
  while (cursor <= period.end) {
    dayOccurrences[cursor.getDay()]++;
    cursor.setDate(cursor.getDate() + 1);
  }

  // Aggregate by day index
  const dayData: { revenue: number; orders: number }[] = Array.from({ length: 7 }, () => ({
    revenue: 0,
    orders: 0,
  }));

  for (const o of completed) {
    const dayIdx = o.createdAt.getDay();
    dayData[dayIdx].revenue += o.grandTotal;
    dayData[dayIdx].orders += 1;
  }

  const days: DayOfWeekMetric[] = dayData.map((d, i) => ({
    day: DAY_NAMES[i],
    dayIndex: i,
    revenue: d.revenue,
    orders: d.orders,
    aov: safeDiv(d.revenue, d.orders),
    normalizedRevenue: safeDiv(d.revenue, dayOccurrences[i] || 1),
    occurrences: dayOccurrences[i],
  }));

  const withData = days.filter(d => d.orders > 0);
  const strongestDay = withData.length > 0
    ? withData.reduce((best, d) => d.normalizedRevenue > best.normalizedRevenue ? d : best, withData[0])
    : null;
  const weakestDay = withData.length > 0
    ? withData.reduce((worst, d) => d.normalizedRevenue < worst.normalizedRevenue ? d : worst, withData[0])
    : null;

  return { days, strongestDay, weakestDay };
}

// ─── TIME-OF-DAY ────────────────────────────────────────────────────────────

export function calculateTimeOfDayMetrics(orders: ParsedOrder[]): TimeOfDayMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  const totalRevenue = completed.reduce((s, o) => s + o.grandTotal, 0);

  // Product revenue by bucket
  type BucketAgg = { revenue: number; orders: number; productMap: Map<string, number> };
  const bucketData = new Map<string, BucketAgg>();
  for (const tb of TIME_BUCKETS) {
    bucketData.set(tb.bucket, { revenue: 0, orders: 0, productMap: new Map() });
  }

  for (const o of completed) {
    const hour = o.createdAt.getHours();
    const bucket = getBucketForHour(hour);
    const agg = bucketData.get(bucket);
    if (!agg) continue;

    agg.revenue += o.grandTotal;
    agg.orders += 1;

    for (const item of o.items) {
      const name = item.name;
      agg.productMap.set(name, (agg.productMap.get(name) || 0) + item.price * item.quantity);
    }
  }

  const buckets: TimeBucketMetric[] = TIME_BUCKETS.map(tb => {
    const agg = bucketData.get(tb.bucket)!;
    const topProducts = Array.from(agg.productMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, revenue]) => ({ name, revenue }));

    return {
      bucket: tb.bucket,
      label: tb.label,
      startHour: tb.startHour,
      endHour: tb.endHour,
      revenue: agg.revenue,
      orders: agg.orders,
      aov: safeDiv(agg.revenue, agg.orders),
      revenueShare: safeDiv(agg.revenue, totalRevenue),
      topProducts,
    };
  });

  const withOrders = buckets.filter(b => b.orders > 0);
  const peakPeriod = withOrders.length > 0
    ? withOrders.reduce((best, b) => b.revenue > best.revenue ? b : best, withOrders[0])
    : null;
  const weakPeriod = withOrders.length > 0
    ? withOrders.reduce((worst, b) => b.revenue < worst.revenue ? b : worst, withOrders[0])
    : null;

  return { buckets, peakPeriod, weakPeriod };
}

function getBucketForHour(hour: number): string {
  if (hour >= 6 && hour < 10) return "BREAKFAST";
  if (hour >= 10 && hour < 14) return "LUNCH";
  if (hour >= 14 && hour < 17) return "AFTERNOON";
  if (hour >= 17 && hour < 20) return "EVENING";
  if (hour >= 20 && hour < 23) return "DINNER";
  return "LATE_NIGHT";
}
