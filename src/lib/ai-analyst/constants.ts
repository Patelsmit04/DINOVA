// ─── DINOVA AI ANALYST — CONSTANTS & CONFIGURATION ─────────────────────────

import type { DataConfidence, TimeBucket } from "./types";

// ─── VERSION ────────────────────────────────────────────────────────────────

export const ANALYTICS_VERSION = "1.0.0";

// ─── AI CONFIG ──────────────────────────────────────────────────────────────

export const AI_CONFIG = {
  primaryProvider: process.env.AI_PRIMARY_PROVIDER || "openrouter",
  primaryModel: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct",
  fallbackProvider: process.env.AI_FALLBACK_PROVIDER || "huggingface",
  fallbackModel: process.env.HUGGINGFACE_MODEL || "mistralai/Mistral-7B-Instruct-v0.3",
  // Deep Analysis mode
  maxTokens: 3000,
  temperature: 0.3,
  timeoutMs: 25000,
  maxRetries: 1,
  // ASK mode — faster, smaller responses
  askMaxTokens: 1500,
  askTemperature: 0.4,
  askTimeoutMs: 15000,
} as const;

// ─── RATE LIMITS ────────────────────────────────────────────────────────────

export const RATE_LIMITS = {
  maxAnalysesPerHour: 10,
  maxAskQuestionsPerHour: 20,
  maxPricingSimsPerHour: 15,
  maxMonthlyReportsPerMonth: 5,
  cacheTtlMs: 15 * 60 * 1000, // 15 minutes
} as const;

// ─── DATA SUFFICIENCY THRESHOLDS ────────────────────────────────────────────

export const DATA_SUFFICIENCY = {
  INSUFFICIENT: { minOrders: 0, minDays: 0 },
  LIMITED: { minOrders: 5, minDays: 2 },
  USABLE: { minOrders: 20, minDays: 7 },
  STRONG: { minOrders: 50, minDays: 14 },
  HIGH_CONFIDENCE: { minOrders: 100, minDays: 30 },
} as const satisfies Record<DataConfidence, { minOrders: number; minDays: number }>;

// ─── PRODUCT CLASSIFICATION THRESHOLDS ──────────────────────────────────────

export const PRODUCT_THRESHOLDS = {
  starMinRevenueShare: 0.10,       // ≥10% revenue share
  starMinUnitShare: 0.08,          // ≥8% unit share
  revenueDriverMinRevShare: 0.06,  // ≥6% revenue share
  growthMinGrowthPct: 20,          // ≥20% growth
  atRiskMinDeclinePct: -15,        // ≤-15% growth
  lowSellerMaxRevShare: 0.02,      // ≤2% revenue share
  deadMaxOrders: 2,                // ≤2 orders in period
  deadMinDaysActive: 14,           // must have been available ≥14 days
  emergingMaxDays: 7,              // product active ≤7 days
} as const;

// ─── ANOMALY DETECTION THRESHOLDS ───────────────────────────────────────────

export const ANOMALY_THRESHOLDS = {
  percentageDeviation: 25,   // flag if ±25% from baseline
  zScoreThreshold: 2.0,      // flag if z-score > 2.0
  minDataPoints: 5,          // need ≥5 data points for baseline
} as const;

// ─── TIME BUCKETS ───────────────────────────────────────────────────────────

export const TIME_BUCKETS: { bucket: TimeBucket; label: string; startHour: number; endHour: number }[] = [
  { bucket: "BREAKFAST",  label: "Breakfast (6AM–10AM)",  startHour: 6,  endHour: 10 },
  { bucket: "LUNCH",      label: "Lunch (10AM–2PM)",      startHour: 10, endHour: 14 },
  { bucket: "AFTERNOON",  label: "Afternoon (2PM–5PM)",   startHour: 14, endHour: 17 },
  { bucket: "EVENING",    label: "Evening (5PM–8PM)",     startHour: 17, endHour: 20 },
  { bucket: "DINNER",     label: "Dinner (8PM–11PM)",     startHour: 20, endHour: 23 },
  { bucket: "LATE_NIGHT", label: "Late Night (11PM–6AM)", startHour: 23, endHour: 6  },
];

// ─── DAY NAMES ──────────────────────────────────────────────────────────────

export const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
] as const;

// ─── OPPORTUNITY SCORING ────────────────────────────────────────────────────

export const CONFIDENCE_SCORES: Record<DataConfidence, number> = {
  INSUFFICIENT: 0.1,
  LIMITED: 0.3,
  USABLE: 0.6,
  STRONG: 0.8,
  HIGH_CONFIDENCE: 1.0,
};

export const EFFORT_SCORES: Record<string, number> = {
  LOW: 1.0,
  MEDIUM: 0.6,
  HIGH: 0.3,
};

// ─── FORMATTING ─────────────────────────────────────────────────────────────

export function formatCurrency(value: number, currency: string = "INR"): string {
  if (currency === "INR") {
    return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number | null): string {
  if (value === null) return "N/A";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function safeDiv(numerator: number, denominator: number, fallback: number = 0): number {
  return denominator === 0 ? fallback : numerator / denominator;
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : null;
  return ((current - previous) / previous) * 100;
}
