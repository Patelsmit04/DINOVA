// ─── REVENUE ANALYTICS — Deterministic Revenue Calculations ────────────────
import type { ParsedOrder, RevenueMetrics, Period } from "../types";
import { percentChange, safeDiv } from "../constants";

export function calculateRevenueMetrics(
  orders: ParsedOrder[],
  period: Period,
  previousOrders: ParsedOrder[] | null,
  previousPeriod: Period | null
): RevenueMetrics {
  const totalRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);
  const previousPeriodRevenue = previousOrders
    ? previousOrders.reduce((sum, o) => sum + o.grandTotal, 0)
    : null;

  // Daily revenue - continuous date timeline for the entire period
  const dailyMap = new Map<string, number>();
  const curDate = new Date(period.start);
  const endDate = new Date(period.end);
  while (curDate <= endDate) {
    dailyMap.set(curDate.toISOString().split("T")[0], 0);
    curDate.setDate(curDate.getDate() + 1);
  }
  for (const o of orders) {
    const d = o.createdAt.toISOString().split("T")[0];
    dailyMap.set(d, (dailyMap.get(d) || 0) + o.grandTotal);
  }

  const dailyRevenue = Array.from(dailyMap.entries())
    .map(([date, revenue]) => ({ date, revenue }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Weekly revenue
  const weeklyMap = new Map<string, number>();
  for (const o of orders) {
    const d = o.createdAt;
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + yearStart.getDay() + 1) / 7);
    const weekKey = `${d.getFullYear()}-W${String(weekNum).padStart(2, "0")}`;
    weeklyMap.set(weekKey, (weeklyMap.get(weekKey) || 0) + o.grandTotal);
  }
  const weeklyRevenue = Array.from(weeklyMap.entries())
    .map(([week, revenue]) => ({ week, revenue }))
    .sort((a, b) => a.week.localeCompare(b.week));

  // Monthly revenue
  const monthlyMap = new Map<string, number>();
  for (const o of orders) {
    const d = o.createdAt;
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + o.grandTotal);
  }
  const monthlyRevenue = Array.from(monthlyMap.entries())
    .map(([month, revenue]) => ({ month, revenue }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // Highest / lowest revenue day (prioritize active days)
  let highestRevenueDay: { date: string; revenue: number } | null = null;
  let lowestRevenueDay: { date: string; revenue: number } | null = null;
  const activeDays = dailyRevenue.filter(dr => dr.revenue > 0);
  const daysToEvaluate = activeDays.length > 0 ? activeDays : dailyRevenue;
  for (const dr of daysToEvaluate) {
    if (!highestRevenueDay || dr.revenue > highestRevenueDay.revenue) highestRevenueDay = dr;
    if (!lowestRevenueDay || dr.revenue < lowestRevenueDay.revenue) lowestRevenueDay = dr;
  }

  // Revenue concentration: top 20% of days as % of total
  const sortedDaily = [...dailyRevenue].sort((a, b) => b.revenue - a.revenue);
  const top20Count = Math.max(1, Math.ceil(sortedDaily.length * 0.2));
  const top20Revenue = sortedDaily.slice(0, top20Count).reduce((s, d) => s + d.revenue, 0);
  const revenueConcentration = safeDiv(top20Revenue, totalRevenue, 0);

  const dailyAverageRevenue = safeDiv(totalRevenue, period.activeSalesDays || 1);

  return {
    totalRevenue,
    previousPeriodRevenue,
    revenueGrowthPercent: previousPeriodRevenue !== null ? percentChange(totalRevenue, previousPeriodRevenue) : null,
    revenueGrowthAbsolute: previousPeriodRevenue !== null ? totalRevenue - previousPeriodRevenue : null,
    dailyAverageRevenue,
    highestRevenueDay,
    lowestRevenueDay,
    dailyRevenue,
    weeklyRevenue,
    monthlyRevenue,
    revenueConcentration,
  };
}
