// ─── ORDER ANALYTICS — Deterministic Order & AOV Calculations ──────────────
import type { ParsedOrder, OrderMetrics } from "../types";
import { percentChange, safeDiv } from "../constants";

export function calculateOrderMetrics(
  orders: ParsedOrder[],
  previousOrders: ParsedOrder[] | null
): OrderMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));
  const cancelled = orders.filter(o => o.status === "CANCELLED");

  const totalOrders = orders.length;
  const completedOrders = completed.length;
  const cancelledOrders = cancelled.length;
  const totalRevenue = completed.reduce((s, o) => s + o.grandTotal, 0);
  const averageOrderValue = safeDiv(totalRevenue, completedOrders);

  // Previous period
  const prevCompleted = previousOrders
    ? previousOrders.filter(o => completedStatuses.includes(o.status))
    : null;
  const prevOrders = previousOrders ? previousOrders.length : null;
  const prevAOV = prevCompleted && prevCompleted.length > 0
    ? safeDiv(prevCompleted.reduce((s, o) => s + o.grandTotal, 0), prevCompleted.length)
    : null;

  // Total units sold
  const totalUnitsSold = completed.reduce((sum, o) => {
    return sum + o.items.reduce((s, i) => s + i.quantity, 0);
  }, 0);

  // Order size distribution
  const ranges = [
    { range: "₹0–200", min: 0, max: 200 },
    { range: "₹200–500", min: 200, max: 500 },
    { range: "₹500–1000", min: 500, max: 1000 },
    { range: "₹1000–2000", min: 1000, max: 2000 },
    { range: "₹2000+", min: 2000, max: Infinity },
  ];
  const orderSizeDistribution = ranges.map(r => ({
    range: r.range,
    count: completed.filter(o => o.grandTotal >= r.min && o.grandTotal < r.max).length,
  }));

  // High/low value
  const highThreshold = averageOrderValue * 1.5;
  const lowThreshold = averageOrderValue * 0.5;
  const highValueOrders = completed.filter(o => o.grandTotal >= highThreshold).length;
  const lowValueOrders = completed.filter(o => o.grandTotal <= lowThreshold && o.grandTotal > 0).length;

  return {
    totalOrders,
    previousPeriodOrders: prevOrders,
    orderGrowthPercent: prevOrders !== null ? percentChange(totalOrders, prevOrders) : null,
    completedOrders,
    cancelledOrders,
    averageOrderValue,
    previousAOV: prevAOV,
    aovGrowthPercent: prevAOV !== null ? percentChange(averageOrderValue, prevAOV) : null,
    totalUnitsSold,
    orderSizeDistribution,
    highValueOrders,
    lowValueOrders,
  };
}
