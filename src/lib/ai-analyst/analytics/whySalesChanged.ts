// ─── WHY SALES CHANGED — Revenue Decomposition Engine ──────────────────────
import type { ParsedOrder, SalesChangeDecomposition } from "../types";
import { safeDiv, percentChange } from "../constants";

export function calculateSalesChangeDecomposition(
  currentOrders: ParsedOrder[],
  previousOrders: ParsedOrder[]
): SalesChangeDecomposition | null {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const current = currentOrders.filter(o => completedStatuses.includes(o.status));
  const previous = previousOrders.filter(o => completedStatuses.includes(o.status));

  if (previous.length === 0) return null;

  const currentRevenue = current.reduce((s, o) => s + o.grandTotal, 0);
  const previousRevenue = previous.reduce((s, o) => s + o.grandTotal, 0);
  const currentAOV = safeDiv(currentRevenue, current.length);
  const previousAOV = safeDiv(previousRevenue, previous.length);

  // Product-level decomposition
  const currentProductRev = new Map<string, number>();
  const previousProductRev = new Map<string, number>();

  for (const o of current) {
    for (const item of o.items) {
      const name = item.name;
      currentProductRev.set(name, (currentProductRev.get(name) || 0) + item.price * item.quantity);
    }
  }
  for (const o of previous) {
    for (const item of o.items) {
      const name = item.name;
      previousProductRev.set(name, (previousProductRev.get(name) || 0) + item.price * item.quantity);
    }
  }

  // Largest product contributors (positive and negative)
  const allProducts = new Set([...currentProductRev.keys(), ...previousProductRev.keys()]);
  const productChanges: { name: string; revenueChange: number }[] = [];
  for (const name of allProducts) {
    const curr = currentProductRev.get(name) || 0;
    const prev = previousProductRev.get(name) || 0;
    productChanges.push({ name, revenueChange: curr - prev });
  }
  productChanges.sort((a, b) => Math.abs(b.revenueChange) - Math.abs(a.revenueChange));

  // Category-level decomposition
  const currentCatRev = new Map<string, { name: string; revenue: number }>();
  const previousCatRev = new Map<string, { name: string; revenue: number }>();

  for (const o of current) {
    for (const item of o.items) {
      const catId = item.categoryId || "unknown";
      const existing = currentCatRev.get(catId) || { name: catId, revenue: 0 };
      existing.revenue += item.price * item.quantity;
      currentCatRev.set(catId, existing);
    }
  }
  for (const o of previous) {
    for (const item of o.items) {
      const catId = item.categoryId || "unknown";
      const existing = previousCatRev.get(catId) || { name: catId, revenue: 0 };
      existing.revenue += item.price * item.quantity;
      previousCatRev.set(catId, existing);
    }
  }

  let largestCatContributor: { name: string; revenueChange: number } | null = null;
  const allCats = new Set([...currentCatRev.keys(), ...previousCatRev.keys()]);
  for (const catId of allCats) {
    const curr = currentCatRev.get(catId)?.revenue || 0;
    const prev = previousCatRev.get(catId)?.revenue || 0;
    const change = curr - prev;
    if (!largestCatContributor || Math.abs(change) > Math.abs(largestCatContributor.revenueChange)) {
      largestCatContributor = {
        name: currentCatRev.get(catId)?.name || previousCatRev.get(catId)?.name || catId,
        revenueChange: change,
      };
    }
  }

  // Day-level: strongest and weakest days (by revenue in current period)
  const dayMap = new Map<string, number>();
  for (const o of current) {
    const dayName = o.createdAt.toLocaleDateString("en-US", { weekday: "long" });
    dayMap.set(dayName, (dayMap.get(dayName) || 0) + o.grandTotal);
  }
  const dayEntries = Array.from(dayMap.entries());
  const strongestDay = dayEntries.length > 0
    ? dayEntries.reduce((best, [day, rev]) => rev > best.revenue ? { day, revenue: rev } : best, { day: dayEntries[0][0], revenue: dayEntries[0][1] })
    : null;
  const weakestDay = dayEntries.length > 0
    ? dayEntries.reduce((worst, [day, rev]) => rev < worst.revenue ? { day, revenue: rev } : worst, { day: dayEntries[0][0], revenue: dayEntries[0][1] })
    : null;

  return {
    revenueChange: currentRevenue - previousRevenue,
    revenueChangePercent: percentChange(currentRevenue, previousRevenue) || 0,
    orderCountChange: current.length - previous.length,
    orderCountChangePercent: percentChange(current.length, previous.length) || 0,
    aovChange: currentAOV - previousAOV,
    aovChangePercent: percentChange(currentAOV, previousAOV) || 0,
    largestProductContributors: productChanges.slice(0, 5),
    largestCategoryContributor: largestCatContributor,
    strongestDay,
    weakestDay,
  };
}
