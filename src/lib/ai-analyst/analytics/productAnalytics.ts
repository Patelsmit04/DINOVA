// ─── PRODUCT ANALYTICS — Deterministic Product/Menu Intelligence ───────────
import type { ParsedOrder, ProductMetric, ProductMetrics, ProductClassification } from "../types";
import { percentChange, safeDiv, PRODUCT_THRESHOLDS } from "../constants";

interface ProductCatalog {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string | null;
  price: number;
  isAvailable: boolean;
  createdAt: Date;
}

export function calculateProductMetrics(
  orders: ParsedOrder[],
  previousOrders: ParsedOrder[] | null,
  catalog: ProductCatalog[],
  periodDays: number
): ProductMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));
  const prevCompleted = previousOrders
    ? previousOrders.filter(o => completedStatuses.includes(o.status))
    : null;

  // Build current period product map
  const currentMap = new Map<string, { unitsSold: number; revenue: number; orderCount: number }>();
  for (const o of completed) {
    for (const item of o.items) {
      const key = item.productId || item.name;
      const existing = currentMap.get(key) || { unitsSold: 0, revenue: 0, orderCount: 0 };
      existing.unitsSold += item.quantity;
      existing.revenue += item.price * item.quantity;
      existing.orderCount += 1;
      currentMap.set(key, existing);
    }
  }

  // Previous period product map
  const prevMap = new Map<string, { unitsSold: number; revenue: number }>();
  if (prevCompleted) {
    for (const o of prevCompleted) {
      for (const item of o.items) {
        const key = item.productId || item.name;
        const existing = prevMap.get(key) || { unitsSold: 0, revenue: 0 };
        existing.unitsSold += item.quantity;
        existing.revenue += item.price * item.quantity;
        prevMap.set(key, existing);
      }
    }
  }

  // Total revenue for share calculations
  const totalRevenue = completed.reduce((s, o) => s + o.grandTotal, 0);
  const totalUnits = Array.from(currentMap.values()).reduce((s, v) => s + v.unitsSold, 0);

  // Build catalog lookup
  const catalogMap = new Map<string, ProductCatalog>();
  for (const p of catalog) {
    catalogMap.set(p.id, p);
    catalogMap.set(p.name.toLowerCase().trim(), p);
  }

  // Build product metrics
  const products: ProductMetric[] = [];
  for (const [key, data] of currentMap.entries()) {
    const cat = catalogMap.get(key) || catalogMap.get(key.toLowerCase().trim());
    const prev = prevMap.get(key);

    const revenueShare = safeDiv(data.revenue, totalRevenue);
    const unitShare = safeDiv(data.unitsSold, totalUnits);
    const revenueGrowthPercent = prev ? percentChange(data.revenue, prev.revenue) : null;
    const unitGrowthPercent = prev ? percentChange(data.unitsSold, prev.unitsSold) : null;

    // Determine days active
    const catItem = cat;
    const daysActive = catItem
      ? Math.min(periodDays, Math.ceil((Date.now() - catItem.createdAt.getTime()) / 86400000))
      : periodDays;

    const classification = classifyProduct(
      revenueShare,
      unitShare,
      revenueGrowthPercent,
      data.orderCount,
      daysActive
    );

    const recentMomentum = determineMomentum(
      revenueGrowthPercent,
      unitGrowthPercent,
      prev !== undefined,
      daysActive
    );

    products.push({
      productId: cat?.id || key,
      name: cat?.name || key,
      categoryId: cat?.categoryId || null,
      categoryName: cat?.categoryName,
      imageUrl: cat?.imageUrl || null,
      unitsSold: data.unitsSold,
      revenue: data.revenue,
      orderCount: data.orderCount,
      revenueShare,
      unitShare,
      previousUnitsSold: prev?.unitsSold ?? null,
      previousRevenue: prev?.revenue ?? null,
      revenueGrowthPercent,
      unitGrowthPercent,
      classification,
      recentMomentum,
    });
  }

  // Sort by revenue descending
  products.sort((a, b) => b.revenue - a.revenue);

  return {
    products,
    totalProducts: catalog.length,
    activeProducts: products.length,
    starProducts: products.filter(p => p.classification === "STAR"),
    revenueDrivers: products.filter(p => p.classification === "REVENUE_DRIVER"),
    growthProducts: products.filter(p => p.classification === "GROWTH"),
    atRiskProducts: products.filter(p => p.classification === "AT_RISK"),
    lowSellers: products.filter(p => p.classification === "LOW_SELLER"),
    deadProducts: products.filter(p => p.classification === "DEAD"),
  };
}

function classifyProduct(
  revenueShare: number,
  unitShare: number,
  growthPercent: number | null,
  orderCount: number,
  daysActive: number
): ProductClassification {
  const t = PRODUCT_THRESHOLDS;

  // DEAD: very few orders and active long enough
  if (orderCount <= t.deadMaxOrders && daysActive >= t.deadMinDaysActive) return "DEAD";

  // EMERGING: new product
  if (daysActive <= t.emergingMaxDays) return "EMERGING";

  // STAR: high revenue AND unit share
  if (revenueShare >= t.starMinRevenueShare && unitShare >= t.starMinUnitShare) return "STAR";

  // REVENUE_DRIVER: high revenue share
  if (revenueShare >= t.revenueDriverMinRevShare) return "REVENUE_DRIVER";

  // GROWTH: strong growth
  if (growthPercent !== null && growthPercent >= t.growthMinGrowthPct) return "GROWTH";

  // AT_RISK: declining
  if (growthPercent !== null && growthPercent <= t.atRiskMinDeclinePct) return "AT_RISK";

  // LOW_SELLER: very low share
  if (revenueShare <= t.lowSellerMaxRevShare) return "LOW_SELLER";

  return "STABLE";
}

function determineMomentum(
  revenueGrowth: number | null,
  unitGrowth: number | null,
  hasPrevious: boolean,
  daysActive: number
): ProductMetric["recentMomentum"] {
  if (daysActive <= 7) return "NEW";
  if (!hasPrevious || revenueGrowth === null) return "STABLE";

  const avgGrowth = unitGrowth !== null
    ? (revenueGrowth + unitGrowth) / 2
    : revenueGrowth;

  if (avgGrowth >= 20) return "ACCELERATING";
  if (avgGrowth <= -20) return "DECLINING";
  if (revenueGrowth < -10 && (unitGrowth !== null && unitGrowth > 5)) return "RECOVERING";
  if (Math.abs(avgGrowth) > 30) return "VOLATILE";
  return "STABLE";
}
