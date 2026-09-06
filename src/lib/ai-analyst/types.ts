// ─── DINOVA AI ANALYST — CORE TYPE DEFINITIONS ─────────────────────────────
// All metrics, snapshots, and AI response contracts.
// These types power the entire deterministic analytics engine and AI gateway.

// ─── ENUMS ──────────────────────────────────────────────────────────────────

export type AnalysisMode =
  | "QUICK"
  | "DEEP"
  | "MONTHLY_REPORT"
  | "TARGET_STRATEGY"
  | "PRODUCT"
  | "ASK"
  | "ANOMALY"
  | "PRICING";

export type DataConfidence =
  | "INSUFFICIENT"
  | "LIMITED"
  | "USABLE"
  | "STRONG"
  | "HIGH_CONFIDENCE";

export type ProductClassification =
  | "STAR"
  | "REVENUE_DRIVER"
  | "GROWTH"
  | "STABLE"
  | "EMERGING"
  | "AT_RISK"
  | "LOW_SELLER"
  | "DEAD";

export type TargetType = "REVENUE" | "ORDERS" | "AOV" | "CUSTOM";
export type TargetStatus = "ACTIVE" | "ACHIEVED" | "MISSED" | "CANCELLED";

export type OpportunityType =
  | "AOV"
  | "PRODUCT"
  | "COMBO"
  | "TIMING"
  | "DAY"
  | "CATEGORY"
  | "CUSTOMER"
  | "PRICING"
  | "RETENTION"
  | "ANOMALY"
  | "TARGET";

export type RecommendationStatus =
  | "NEW"
  | "VIEWED"
  | "ACCEPTED"
  | "REJECTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "SKIPPED";

export type OutcomeResult = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export type TimeBucket =
  | "BREAKFAST"
  | "LUNCH"
  | "AFTERNOON"
  | "EVENING"
  | "DINNER"
  | "LATE_NIGHT";

export type AnomalyType =
  | "REVENUE_SPIKE"
  | "REVENUE_DROP"
  | "ORDER_SPIKE"
  | "ORDER_DROP"
  | "AOV_SPIKE"
  | "AOV_DROP"
  | "PRODUCT_SPIKE"
  | "PRODUCT_DROP";

// ─── PERIOD ─────────────────────────────────────────────────────────────────

export interface Period {
  start: Date;
  end: Date;
  label: string;            // e.g. "Sep 1–30, 2026"
  daysInPeriod: number;
  activeSalesDays: number;  // days with at least 1 order
}

// ─── ORDER ITEM (parsed from JSON) ─────────────────────────────────────────

export interface ParsedOrderItem {
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  categoryId?: string | null;
  unit?: string | null;
  foodType?: string;
}

export interface ParsedOrder {
  id: string;
  orderNumber: number;
  tableNumber?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items: ParsedOrderItem[];
  subtotal: number;
  grandTotal: number;
  status: string;
  createdAt: Date;
  billId?: string | null;
}

// ─── REVENUE METRICS ────────────────────────────────────────────────────────

export interface RevenueMetrics {
  totalRevenue: number;
  previousPeriodRevenue: number | null;
  revenueGrowthPercent: number | null;
  revenueGrowthAbsolute: number | null;
  dailyAverageRevenue: number;
  highestRevenueDay: { date: string; revenue: number } | null;
  lowestRevenueDay: { date: string; revenue: number } | null;
  dailyRevenue: { date: string; revenue: number }[];
  weeklyRevenue: { week: string; revenue: number }[];
  monthlyRevenue: { month: string; revenue: number }[];
  revenueConcentration: number; // top-20% days as % of total
}

// ─── ORDER METRICS ──────────────────────────────────────────────────────────

export interface OrderMetrics {
  totalOrders: number;
  previousPeriodOrders: number | null;
  orderGrowthPercent: number | null;
  completedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  previousAOV: number | null;
  aovGrowthPercent: number | null;
  totalUnitsSold: number;
  orderSizeDistribution: { range: string; count: number }[];
  highValueOrders: number;   // above 1.5x AOV
  lowValueOrders: number;    // below 0.5x AOV
}

// ─── PRODUCT METRICS ────────────────────────────────────────────────────────

export interface ProductMetric {
  productId: string;
  name: string;
  categoryId?: string | null;
  categoryName?: string;
  imageUrl?: string | null;
  unitsSold: number;
  revenue: number;
  orderCount: number;
  revenueShare: number;        // % of total revenue
  unitShare: number;           // % of total units
  previousUnitsSold: number | null;
  previousRevenue: number | null;
  revenueGrowthPercent: number | null;
  unitGrowthPercent: number | null;
  classification: ProductClassification;
  recentMomentum: "ACCELERATING" | "STABLE" | "DECLINING" | "VOLATILE" | "NEW" | "RECOVERING";
}

export interface ProductMetrics {
  products: ProductMetric[];
  totalProducts: number;
  activeProducts: number;     // products with at least 1 sale
  starProducts: ProductMetric[];
  revenueDrivers: ProductMetric[];
  growthProducts: ProductMetric[];
  atRiskProducts: ProductMetric[];
  lowSellers: ProductMetric[];
  deadProducts: ProductMetric[];
}

// ─── CATEGORY METRICS ───────────────────────────────────────────────────────

export interface CategoryMetric {
  categoryId: string;
  categoryName: string;
  revenue: number;
  unitsSold: number;
  orderCount: number;
  revenueShare: number;
  productCount: number;
  avgProductRevenue: number;
  previousRevenue: number | null;
  revenueGrowthPercent: number | null;
}

export interface CategoryMetrics {
  categories: CategoryMetric[];
  topCategory: CategoryMetric | null;
  weakestCategory: CategoryMetric | null;
  concentrationIndex: number; // HHI or top-category %
}

// ─── DAY-OF-WEEK METRICS ───────────────────────────────────────────────────

export interface DayOfWeekMetric {
  day: string;                  // Monday, Tuesday, etc.
  dayIndex: number;             // 0 = Sunday ... 6 = Saturday
  revenue: number;
  orders: number;
  aov: number;
  normalizedRevenue: number;    // average per occurrence
  occurrences: number;
}

export interface DayOfWeekMetrics {
  days: DayOfWeekMetric[];
  strongestDay: DayOfWeekMetric | null;
  weakestDay: DayOfWeekMetric | null;
}

// ─── TIME-OF-DAY METRICS ───────────────────────────────────────────────────

export interface TimeBucketMetric {
  bucket: TimeBucket;
  label: string;                // "Breakfast (6AM–10AM)"
  startHour: number;
  endHour: number;
  revenue: number;
  orders: number;
  aov: number;
  revenueShare: number;
  topProducts: { name: string; revenue: number }[];
}

export interface TimeOfDayMetrics {
  buckets: TimeBucketMetric[];
  peakPeriod: TimeBucketMetric | null;
  weakPeriod: TimeBucketMetric | null;
}

// ─── PAIRING / CO-OCCURRENCE ────────────────────────────────────────────────

export interface ProductPairing {
  productA: { id: string; name: string };
  productB: { id: string; name: string };
  coOccurrenceCount: number;
  support: number;              // pair count / total orders
  confidence: number;           // pair count / orders containing A
  lift: number;                 // confidence / (orders containing B / total orders)
  potentialComboRevenue: number;
}

export interface PairingMetrics {
  pairings: ProductPairing[];
  topPairings: ProductPairing[];
  comboOpportunities: ProductPairing[];
}

// ─── ANOMALY ────────────────────────────────────────────────────────────────

export interface Anomaly {
  id: string;
  type: AnomalyType;
  metric: string;
  date: string;
  observedValue: number;
  baselineValue: number;
  deviationPercent: number;
  severity: "LOW" | "MEDIUM" | "HIGH";
  description: string;
}

export interface AnomalyMetrics {
  anomalies: Anomaly[];
  hasRevenueAnomaly: boolean;
  hasOrderAnomaly: boolean;
  hasProductAnomaly: boolean;
}

// ─── TARGET METRICS ─────────────────────────────────────────────────────────

export interface TargetMetric {
  targetId: string;
  targetType: TargetType;
  targetValue: number;
  currentActual: number;
  remainingGap: number;
  daysRemaining: number;
  daysElapsed: number;
  requiredDailyPace: number;
  currentDailyPace: number;
  projectedFinalResult: number;
  onTrack: boolean;
  achievementPercent: number;
  requiredImprovement: number; // % improvement needed
}

export interface TargetMetrics {
  targets: TargetMetric[];
  activeTargets: number;
}

// ─── FORECAST METRICS ───────────────────────────────────────────────────────

export interface ForecastMetrics {
  currentRunRate: number;       // daily
  projectedPeriodEnd: number;
  targetAttainmentProjection: number | null;
  requiredPace: number | null;
  forecastMethod: string;
  historicalWindowDays: number;
  confidence: DataConfidence;
  limitations: string[];
}

// ─── PRICING METRICS ────────────────────────────────────────────────────────

export interface PricingScenario {
  productId: string;
  productName: string;
  currentPrice: number;
  proposedPrice: number;
  changePercent: number;
  currentVolume: number;
  currentRevenue: number;
  estimatedNewVolume: number | null;
  estimatedNewRevenue: number;
  estimatedContribution: number | null;
  elasticityAvailable: boolean;
  elasticityNote: string;
}

export interface PricingMetrics {
  scenarios: PricingScenario[];
  elasticityData: boolean;
}

// ─── CUSTOMER / RFM METRICS ────────────────────────────────────────────────

export interface CustomerSegment {
  segment: string;             // Champions, Loyal, At Risk, New, etc.
  count: number;
  revenue: number;
  revenueShare: number;
  avgFrequency: number;
  avgRecency: number;
  avgMonetary: number;
}

export interface CustomerMetrics {
  available: boolean;
  totalIdentifiedCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
  newCustomers: number;
  segments: CustomerSegment[];
  revenueConcentration: number; // top 20% customer share
  dataLimitation: string | null;
}

// ─── DATA QUALITY ───────────────────────────────────────────────────────────

export interface DataQualityMetrics {
  confidence: DataConfidence;
  totalOrders: number;
  activeSalesDays: number;
  dateRange: { start: string; end: string };
  totalProducts: number;
  totalProductsWithSales: number;
  hasCustomerData: boolean;
  hasCostData: boolean;
  hasTableData: boolean;
  missingFields: string[];
  limitations: string[];
}

// ─── WHY SALES CHANGED ─────────────────────────────────────────────────────

export interface SalesChangeDecomposition {
  revenueChange: number;
  revenueChangePercent: number;
  orderCountChange: number;
  orderCountChangePercent: number;
  aovChange: number;
  aovChangePercent: number;
  largestProductContributors: {
    name: string;
    revenueChange: number;
  }[];
  largestCategoryContributor: {
    name: string;
    revenueChange: number;
  } | null;
  strongestDay: { day: string; revenue: number } | null;
  weakestDay: { day: string; revenue: number } | null;
}

// ─── OPPORTUNITY ────────────────────────────────────────────────────────────

export interface Opportunity {
  opportunityId: string;
  title: string;
  type: OpportunityType;
  estimatedImpact: number;     // estimated ₹ impact
  confidence: DataConfidence;
  effort: "LOW" | "MEDIUM" | "HIGH";
  priorityScore: number;       // impact × confidence ÷ effort
  evidence: string;
  recommendedAction: string;
  status: "IDENTIFIED" | "REVIEWED" | "ACTIONED" | "DISMISSED";
}

// ─── MASTER ANALYTICS SNAPSHOT ──────────────────────────────────────────────

export interface AnalyticsSnapshot {
  analyticsVersion: string;
  generatedAt: string;
  shopId: string;
  currency: string;
  period: Period;
  previousPeriod: Period | null;
  revenue: RevenueMetrics;
  orders: OrderMetrics;
  products: ProductMetrics;
  categories: CategoryMetrics;
  dayOfWeek: DayOfWeekMetrics;
  timeOfDay: TimeOfDayMetrics;
  pairings: PairingMetrics;
  anomalies: AnomalyMetrics;
  targets: TargetMetrics | null;
  forecast: ForecastMetrics | null;
  pricing: PricingMetrics | null;
  customers: CustomerMetrics | null;
  salesChange: SalesChangeDecomposition | null;
  dataQuality: DataQualityMetrics;
  opportunities: Opportunity[];
}

// ─── AI REQUEST / RESPONSE CONTRACTS ────────────────────────────────────────

export interface AIAnalystRequest {
  shopId: string;
  mode: AnalysisMode;
  snapshot: AnalyticsSnapshot;
  userQuestion?: string;       // for ASK mode
  pricingScenarios?: PricingScenario[]; // for PRICING mode
  maxTokens?: number;
  temperature?: number;
}

export interface AIObservation {
  title: string;
  fact: string;
  interpretation: string;
  importance: "HIGH" | "MEDIUM" | "LOW";
}

export interface AIStrategy {
  title: string;
  why: string;
  actions: string[];
  risk: string;
  confidence: number; // 0.0 to 1.0
}

export interface AIAnalystResponse {
  executiveSummary: string;
  observations: AIObservation[];
  insights: string[];
  strategies: AIStrategy[];
  opportunities: {
    title: string;
    type: OpportunityType;
    action: string;
    evidence: string;
    impact: "HIGH" | "MEDIUM" | "LOW";
  }[];
  pricingSuggestions: {
    product: string;
    suggestion: string;
    rationale: string;
  }[];
  questionsToInvestigate: string[];
  limitations: string[];
  actionChecklist: {
    action: string;
    priority: "HIGH" | "MEDIUM" | "LOW";
    effort: "LOW" | "MEDIUM" | "HIGH";
    evidence: string;
  }[];
  confidence: DataConfidence;
}

// ─── MONTHLY REPORT ─────────────────────────────────────────────────────────

export interface MonthlyReportData {
  period: { month: number; year: number; label: string };
  executiveSummary: string;
  revenuePerformance: RevenueMetrics;
  orderPerformance: OrderMetrics;
  targetAchievement: TargetMetric[] | null;
  forecast: ForecastMetrics | null;
  productWinners: ProductMetric[];
  productRisks: ProductMetric[];
  categoryTrends: CategoryMetric[];
  customerTrends: CustomerMetrics | null;
  pairingOpportunities: ProductPairing[];
  anomalies: Anomaly[];
  pricingOpportunities: PricingScenario[];
  marginNotes: string;
  topGrowthOpportunities: Opportunity[];
  recommendedStrategy: AIStrategy[];
  actionChecklist: AIAnalystResponse["actionChecklist"];
  previousRecommendationOutcomes: {
    title: string;
    outcome: OutcomeResult | null;
    notes: string | null;
  }[];
  dataLimitations: string[];
  confidenceLevel: DataConfidence;
}
