// ─── CATEGORY ANALYTICS — Deterministic Category Intelligence ──────────────
import type { ParsedOrder, CategoryMetric, CategoryMetrics } from "../types";
import { percentChange, safeDiv } from "../constants";

interface CategoryInfo {
  id: string;
  name: string;
}

export function calculateCategoryMetrics(
  orders: ParsedOrder[],
  previousOrders: ParsedOrder[] | null,
  categories: CategoryInfo[],
  productCategoryMap: Map<string, { categoryId: string; categoryName: string }>
): CategoryMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));
  const prevCompleted = previousOrders?.filter(o => completedStatuses.includes(o.status)) ?? null;

  // Current period category aggregation
  const catMap = new Map<string, { revenue: number; unitsSold: number; orderIds: Set<string>; productIds: Set<string> }>();

  for (const o of completed) {
    for (const item of o.items) {
      const key = item.productId || item.name;
      const catInfo = item.categoryId
        ? { categoryId: item.categoryId, categoryName: categories.find(c => c.id === item.categoryId)?.name || "Unknown" }
        : productCategoryMap.get(key) || productCategoryMap.get(key.toLowerCase().trim());

      if (!catInfo) continue;

      const existing = catMap.get(catInfo.categoryId) || {
        revenue: 0, unitsSold: 0, orderIds: new Set<string>(), productIds: new Set<string>(),
      };
      existing.revenue += item.price * item.quantity;
      existing.unitsSold += item.quantity;
      existing.orderIds.add(o.id);
      existing.productIds.add(key);
      catMap.set(catInfo.categoryId, existing);
    }
  }

  // Previous period category map
  const prevCatMap = new Map<string, number>();
  if (prevCompleted) {
    for (const o of prevCompleted) {
      for (const item of o.items) {
        const key = item.productId || item.name;
        const catInfo = item.categoryId
          ? { categoryId: item.categoryId }
          : productCategoryMap.get(key) || productCategoryMap.get(key.toLowerCase().trim());
        if (!catInfo) continue;
        prevCatMap.set(catInfo.categoryId, (prevCatMap.get(catInfo.categoryId) || 0) + item.price * item.quantity);
      }
    }
  }

  const totalRevenue = Array.from(catMap.values()).reduce((s, v) => s + v.revenue, 0);

  const categoryMetrics: CategoryMetric[] = [];
  for (const cat of categories) {
    const data = catMap.get(cat.id);
    if (!data) continue;

    const prevRev = prevCatMap.get(cat.id);
    categoryMetrics.push({
      categoryId: cat.id,
      categoryName: cat.name,
      revenue: data.revenue,
      unitsSold: data.unitsSold,
      orderCount: data.orderIds.size,
      revenueShare: safeDiv(data.revenue, totalRevenue),
      productCount: data.productIds.size,
      avgProductRevenue: safeDiv(data.revenue, data.productIds.size),
      previousRevenue: prevRev ?? null,
      revenueGrowthPercent: prevRev !== undefined ? percentChange(data.revenue, prevRev) : null,
    });
  }

  categoryMetrics.sort((a, b) => b.revenue - a.revenue);

  // Concentration index (HHI-like: sum of squared shares)
  const concentrationIndex = categoryMetrics.reduce((s, c) => s + c.revenueShare ** 2, 0);

  return {
    categories: categoryMetrics,
    topCategory: categoryMetrics[0] || null,
    weakestCategory: categoryMetrics[categoryMetrics.length - 1] || null,
    concentrationIndex,
  };
}
