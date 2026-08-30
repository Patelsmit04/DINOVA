import { prisma } from "@/lib/db";
import { coercePlan, SUBSCRIPTION_PLANS, SubscriptionStatusInfo } from "./subscription";

export async function getShopSubscriptionInfo(shopId: string): Promise<SubscriptionStatusInfo> {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      createdAt: true,
      currency: true,
      subscription: true,
    },
  });

  const shopCurrency: "INR" | "USD" = shop?.currency === "USD" ? "USD" : "INR";

  if (!shop) {
    return {
      plan: "STARTER",
      status: "ACTIVE",
      isTrial: false,
      trialDaysLeft: 0,
      isExpired: false,
      maxTables: 10,
      maxDevices: 1,
      endDate: null,
      currency: "INR",
    };
  }

  const now = new Date();
  const sub = shop.subscription;

  // Calculate 14-day free trial from shop creation date
  const trialEndDate = new Date(shop.createdAt);
  trialEndDate.setDate(trialEndDate.getDate() + 14);

  const trialMsLeft = trialEndDate.getTime() - now.getTime();
  const trialDaysLeft = Math.max(0, Math.ceil(trialMsLeft / (1000 * 60 * 60 * 24)));
  const isTrialActive = trialMsLeft > 0 && (!sub || sub.plan === "FREE" || sub.plan === "TRIAL");

  if (isTrialActive) {
    return {
      plan: "14-Day Free Trial",
      status: "ACTIVE",
      isTrial: true,
      trialDaysLeft,
      isExpired: false,
      maxTables: 10,
      maxDevices: 1,
      endDate: trialEndDate.toISOString(),
      currency: shopCurrency,
    };
  }

  // Active Paid Subscription
  if (sub && sub.status === "ACTIVE" && sub.plan !== "FREE" && sub.plan !== "TRIAL") {
    const planKey = coercePlan(sub.plan);
    const planConfig = SUBSCRIPTION_PLANS[planKey] || SUBSCRIPTION_PLANS.STARTER;

    // Check if subscription has expired date
    if (sub.endDate && new Date(sub.endDate) < now) {
      return {
        plan: planConfig.label,
        status: "EXPIRED",
        isTrial: false,
        trialDaysLeft: 0,
        isExpired: true,
        maxTables: planConfig.maxTables,
        maxDevices: planConfig.maxDevices,
        endDate: sub.endDate.toISOString(),
        currency: shopCurrency,
      };
    }

    return {
      plan: planConfig.label,
      status: "ACTIVE",
      isTrial: false,
      trialDaysLeft: 0,
      isExpired: false,
      maxTables: planConfig.maxTables,
      maxDevices: planConfig.maxDevices,
      endDate: sub.endDate ? sub.endDate.toISOString() : null,
      currency: shopCurrency,
    };
  }

  // Expired Trial (past 14 days and no active paid plan)
  return {
    plan: "Free Trial Expired",
    status: "EXPIRED",
    isTrial: false,
    trialDaysLeft: 0,
    isExpired: true,
    maxTables: 10,
    maxDevices: 1,
    endDate: trialEndDate.toISOString(),
    currency: shopCurrency,
  };
}
