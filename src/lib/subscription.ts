export interface PlanPriceConfig {
  monthly: number;
  yearly: number;
}

export interface PlanDetails {
  key: string;
  label: string;
  priceINR: PlanPriceConfig;
  priceUSD: PlanPriceConfig;
  maxTables: number;
  maxDevices: number;
  popular?: boolean;
  features: string[];
  aiAnalystAccess: "none" | "basic" | "full";
}

export const SUBSCRIPTION_PLANS: Record<string, PlanDetails> = {
  STARTER: {
    key: "STARTER",
    label: "Starter",
    priceINR: { monthly: 149, yearly: 1499 },
    priceUSD: { monthly: 4.99, yearly: 49.99 },
    maxTables: 10,
    maxDevices: 1,
    aiAnalystAccess: "none",
    features: [
      "Digital Menu & WhatsApp Orders",
      "KDS (Kitchen Display System)",
      "Basic Product Insights",
    ],
  },
  PRO: {
    key: "PRO",
    label: "Pro",
    priceINR: { monthly: 249, yearly: 2499 },
    priceUSD: { monthly: 9.99, yearly: 99.99 },
    maxTables: 25,
    maxDevices: 2,
    aiAnalystAccess: "basic",
    features: [
      "Digital Menu & WhatsApp Orders",
      "KDS (Kitchen Display System)",
      "Advanced Sales & Revenue Analytics",
      "Custom Tax Configurations",
      "DINOVA AI Analyst (Basic Insights)",
    ],
  },
  ENTERPRISE: {
    key: "ENTERPRISE",
    label: "Enterprise",
    priceINR: { monthly: 299, yearly: 2999 },
    priceUSD: { monthly: 14.99, yearly: 149.99 },
    maxTables: 9999, // Unlimited
    maxDevices: 5,
    popular: true,
    aiAnalystAccess: "full",
    features: [
      "Digital Menu & WhatsApp Orders",
      "KDS Mode & Live Table Map",
      "Advanced Sales & Revenue Analytics",
      "Custom Tax Configurations",
      "Priority 24/7 Support",
      "DINOVA AI Analyst (Full Access)",
    ],
  },
};

export function formatPrice(amount: number, currency: "INR" | "USD" | string = "INR") {
  if (currency === "USD") return `$${amount}`;
  return `₹${amount}`;
}

export function coercePlan(planRaw: unknown): string {
  const p = String(planRaw || "").toUpperCase();
  if (p in SUBSCRIPTION_PLANS) return p;
  return "STARTER";
}

export function getGraceEndDate(endDate: Date): Date {
  const grace = new Date(endDate);
  grace.setDate(grace.getDate() + 3);
  return grace;
}

export function getPlanLimit(planRaw?: string | null) {
  const planKey = coercePlan(planRaw);
  const plan = SUBSCRIPTION_PLANS[planKey];
  return {
    maxTables: plan?.maxTables ?? 10,
    maxDevices: plan?.maxDevices ?? 1,
    maxOrdersPerMonth: null,
  };
}

export function isSubscriptionUsable(subscription?: {
  status?: string | null;
  endDate?: Date | string | null;
  graceEndsAt?: Date | string | null;
} | null): boolean {
  if (!subscription) return true;
  const status = (subscription.status || "ACTIVE").toUpperCase();
  if (status === "ACTIVE") return true;
  if (status === "CANCELLED" || status === "EXPIRED") {
    const cutoff = subscription.graceEndsAt || subscription.endDate;
    if (!cutoff) return false;
    return new Date(cutoff) > new Date();
  }
  return false;
}

export interface SubscriptionStatusInfo {
  plan: string;
  status: string;
  isTrial: boolean;
  trialDaysLeft: number;
  isExpired: boolean;
  maxTables: number;
  maxDevices: number;
  endDate: string | null;
  currency: "INR" | "USD";
}
