// ─── SNAPSHOT ENGINE — Master Deterministic Analytics Pipeline ──────────────
import { prisma } from "@/lib/db";
import type { AnalyticsSnapshot, ParsedOrder, ParsedOrderItem, Period, Opportunity } from "../types";
import { ANALYTICS_VERSION, CONFIDENCE_SCORES, EFFORT_SCORES, safeDiv } from "../constants";
import { calculateRevenueMetrics } from "./revenueAnalytics";
import { calculateOrderMetrics } from "./orderAnalytics";
import { calculateProductMetrics } from "./productAnalytics";
import { calculateCategoryMetrics } from "./categoryAnalytics";
import { calculateDayOfWeekMetrics, calculateTimeOfDayMetrics } from "./dayTimeAnalytics";
import { calculatePairingMetrics } from "./pairingAnalytics";
import { calculateAnomalyMetrics } from "./anomalyAnalytics";
import { calculateTargetMetrics } from "./targetAnalytics";
import { calculateForecastMetrics } from "./forecastAnalytics";
import { calculateCustomerMetrics } from "./customerRfmAnalytics";
import { calculateSalesChangeDecomposition } from "./whySalesChanged";
import { evaluateDataSufficiency } from "./dataSufficiency";

export interface SnapshotOptions {
  shopId: string;
  periodDays?: number; // defaults to 30
  includePricing?: boolean;
  includeCustomers?: boolean;
}

export async function buildAnalyticsSnapshot(options: SnapshotOptions): Promise<AnalyticsSnapshot> {
  const { shopId, periodDays = 30 } = options;
  const now = new Date();

  // Period definition
  const periodEnd = now;
  const periodStart = new Date(now.getTime() - periodDays * 86400000);
  const prevPeriodEnd = new Date(periodStart.getTime() - 1);
  const prevPeriodStart = new Date(prevPeriodEnd.getTime() - periodDays * 86400000);

  // Fetch data from database (tenant-scoped)
  const [rawOrders, rawPrevOrders, categories, products, shop, growthTargets] = await Promise.all([
    prisma.order.findMany({
      where: { shopId, createdAt: { gte: periodStart, lte: periodEnd } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: { shopId, createdAt: { gte: prevPeriodStart, lte: prevPeriodEnd } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.category.findMany({ where: { shopId } }),
    prisma.product.findMany({
      where: { shopId },
      include: { category: { select: { name: true } } },
    }),
    prisma.shop.findUnique({
      where: { id: shopId },
      select: { currency: true, businessName: true },
    }),
    prisma.growthTarget.findMany({
      where: { shopId, status: "ACTIVE" },
    }),
  ]);

  const currency = shop?.currency || "INR";

  // Parse orders
  const orders = parseOrders(rawOrders);
  const previousOrders = parseOrders(rawPrevOrders);

  // Build periods
  const activeSalesDays = new Set(orders.map(o => o.createdAt.toISOString().split("T")[0])).size;
  const prevActiveSalesDays = new Set(previousOrders.map(o => o.createdAt.toISOString().split("T")[0])).size;

  const period: Period = {
    start: periodStart,
    end: periodEnd,
    label: formatPeriodLabel(periodStart, periodEnd),
    daysInPeriod: periodDays,
    activeSalesDays,
  };

  const previousPeriod: Period | null = previousOrders.length > 0 ? {
    start: prevPeriodStart,
    end: prevPeriodEnd,
    label: formatPeriodLabel(prevPeriodStart, prevPeriodEnd),
    daysInPeriod: periodDays,
    activeSalesDays: prevActiveSalesDays,
  } : null;

  // Build product catalog for product analytics
  const productCatalog = products.map(p => ({
    id: p.id,
    name: p.name,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    imageUrl: p.imageUrl,
    price: p.price,
    isAvailable: p.isAvailable,
    createdAt: p.createdAt,
  }));

  // Build product-category map
  const productCategoryMap = new Map<string, { categoryId: string; categoryName: string }>();
  for (const p of products) {
    productCategoryMap.set(p.id, { categoryId: p.categoryId, categoryName: p.category.name });
    productCategoryMap.set(p.name.toLowerCase().trim(), { categoryId: p.categoryId, categoryName: p.category.name });
  }

  // Compute all metrics
  const revenueMetrics = calculateRevenueMetrics(orders, period, previousOrders.length > 0 ? previousOrders : null, previousPeriod);
  const orderMetrics = calculateOrderMetrics(orders, previousOrders.length > 0 ? previousOrders : null);
  const productMetrics = calculateProductMetrics(orders, previousOrders.length > 0 ? previousOrders : null, productCatalog, periodDays);
  const categoryMetrics = calculateCategoryMetrics(
    orders,
    previousOrders.length > 0 ? previousOrders : null,
    categories.map(c => ({ id: c.id, name: c.name })),
    productCategoryMap
  );
  const dayOfWeekMetrics = calculateDayOfWeekMetrics(orders, { start: periodStart, end: periodEnd });
  const timeOfDayMetrics = calculateTimeOfDayMetrics(orders);
  const pairingMetrics = calculatePairingMetrics(orders);
  const anomalyMetrics = calculateAnomalyMetrics(orders);
  const customerMetrics = calculateCustomerMetrics(orders);
  const dataQuality = evaluateDataSufficiency(orders, products.map(p => ({ id: p.id, name: p.name })));

  // Target metrics
  const targetMetrics = growthTargets.length > 0
    ? calculateTargetMetrics(growthTargets, orders)
    : null;

  // Forecast
  const activeRevenueTarget = growthTargets.find(t => t.targetType === "REVENUE");
  const forecastMetrics = calculateForecastMetrics(
    orders,
    periodStart,
    periodEnd,
    activeRevenueTarget?.targetValue || null
  );

  // Sales change decomposition
  const salesChange = previousOrders.length > 0
    ? calculateSalesChangeDecomposition(orders, previousOrders)
    : null;

  // Generate opportunities
  const opportunities = generateOpportunities(
    revenueMetrics,
    orderMetrics,
    productMetrics,
    categoryMetrics,
    dayOfWeekMetrics,
    pairingMetrics,
    anomalyMetrics,
    dataQuality
  );

  return {
    analyticsVersion: ANALYTICS_VERSION,
    generatedAt: now.toISOString(),
    shopId,
    currency,
    period,
    previousPeriod,
    revenue: revenueMetrics,
    orders: orderMetrics,
    products: productMetrics,
    categories: categoryMetrics,
    dayOfWeek: dayOfWeekMetrics,
    timeOfDay: timeOfDayMetrics,
    pairings: pairingMetrics,
    anomalies: anomalyMetrics,
    targets: targetMetrics,
    forecast: forecastMetrics,
    pricing: null, // computed on-demand
    customers: customerMetrics,
    salesChange,
    dataQuality,
    opportunities,
  };
}

// ─── HELPERS ────────────────────────────────────────────────────────────────

function parseOrders(rawOrders: any[]): ParsedOrder[] {
  return rawOrders.map(o => {
    let items: ParsedOrderItem[] = [];
    try {
      items = JSON.parse(o.items || "[]");
    } catch {
      items = [];
    }
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      tableNumber: o.tableNumber,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      items,
      subtotal: o.subtotal,
      grandTotal: o.grandTotal,
      status: o.status,
      createdAt: new Date(o.createdAt),
      billId: o.billId,
    };
  });
}

function formatPeriodLabel(start: Date, end: Date): string {
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
  return `${start.toLocaleDateString("en-IN", opts)} – ${end.toLocaleDateString("en-IN", opts)}`;
}

function generateOpportunities(
  revenue: any,
  orders: any,
  products: any,
  categories: any,
  dayOfWeek: any,
  pairings: any,
  anomalies: any,
  dataQuality: any
): Opportunity[] {
  const opps: Opportunity[] = [];
  let oppId = 1;

  const confidenceLevel = dataQuality.confidence as import("../types").DataConfidence;
  const confScore = CONFIDENCE_SCORES[confidenceLevel] || 0.5;

  // AOV opportunity
  if (orders.averageOrderValue > 0 && orders.lowValueOrders > orders.totalOrders * 0.3) {
    opps.push({
      opportunityId: `opp-${oppId++}`,
      title: "Increase Average Order Value",
      type: "AOV",
      estimatedImpact: orders.averageOrderValue * 0.1 * orders.completedOrders,
      confidence: confidenceLevel,
      effort: "MEDIUM",
      priorityScore: 0,
      evidence: `${orders.lowValueOrders} orders (${Math.round(orders.lowValueOrders / orders.totalOrders * 100)}%) are below half the average order value.`,
      recommendedAction: "Introduce combos, upsell prompts, or minimum order incentives.",
      status: "IDENTIFIED",
    });
  }

  // Pairing/Combo opportunity
  if (pairings.comboOpportunities.length > 0) {
    const top = pairings.comboOpportunities[0];
    opps.push({
      opportunityId: `opp-${oppId++}`,
      title: `Bundle: ${top.productA.name} + ${top.productB.name}`,
      type: "COMBO",
      estimatedImpact: top.potentialComboRevenue * 0.15,
      confidence: confidenceLevel,
      effort: "LOW",
      priorityScore: 0,
      evidence: `These products appear together in ${top.coOccurrenceCount} orders with a lift of ${top.lift.toFixed(2)}.`,
      recommendedAction: "Create a combo/bundle offering a slight discount on these items together.",
      status: "IDENTIFIED",
    });
  }

  // Day-specific opportunity
  if (dayOfWeek.weakestDay && dayOfWeek.strongestDay) {
    const weakNorm = dayOfWeek.weakestDay.normalizedRevenue;
    const strongNorm = dayOfWeek.strongestDay.normalizedRevenue;
    if (strongNorm > 0 && weakNorm / strongNorm < 0.5) {
      opps.push({
        opportunityId: `opp-${oppId++}`,
        title: `Boost ${dayOfWeek.weakestDay.day} Sales`,
        type: "DAY",
        estimatedImpact: (strongNorm - weakNorm) * 0.3,
        confidence: confidenceLevel,
        effort: "MEDIUM",
        priorityScore: 0,
        evidence: `${dayOfWeek.weakestDay.day} averages ${Math.round(weakNorm / strongNorm * 100)}% of ${dayOfWeek.strongestDay.day}'s performance.`,
        recommendedAction: `Run a ${dayOfWeek.weakestDay.day}-specific promotion or launch a special menu for that day.`,
        status: "IDENTIFIED",
      });
    }
  }

  // At-risk product opportunity
  for (const prod of products.atRiskProducts.slice(0, 2)) {
    opps.push({
      opportunityId: `opp-${oppId++}`,
      title: `Address Declining Product: ${prod.name}`,
      type: "PRODUCT",
      estimatedImpact: prod.revenue * 0.2,
      confidence: confidenceLevel,
      effort: "MEDIUM",
      priorityScore: 0,
      evidence: `${prod.name} has declined ${Math.abs(prod.revenueGrowthPercent || 0).toFixed(0)}% compared to the previous period.`,
      recommendedAction: "Investigate cause: pricing, visibility, quality, or demand shift. Consider repositioning or promoting.",
      status: "IDENTIFIED",
    });
  }

  // Anomaly investigation
  const highAnomalies = anomalies.anomalies.filter((a: any) => a.severity === "HIGH");
  for (const anom of highAnomalies.slice(0, 2)) {
    opps.push({
      opportunityId: `opp-${oppId++}`,
      title: `Investigate: ${anom.description}`,
      type: "ANOMALY",
      estimatedImpact: Math.abs(anom.observedValue - anom.baselineValue),
      confidence: confidenceLevel,
      effort: "LOW",
      priorityScore: 0,
      evidence: anom.description,
      recommendedAction: "Review operational factors for this date. Check if an event, outage, or promotion caused this deviation.",
      status: "IDENTIFIED",
    });
  }

  // Calculate priority scores
  for (const opp of opps) {
    const effortScore = EFFORT_SCORES[opp.effort] || 0.5;
    opp.priorityScore = Math.round(opp.estimatedImpact * confScore * effortScore);
  }

  // Sort by priority
  opps.sort((a, b) => b.priorityScore - a.priorityScore);

  return opps;
}
