"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, CreditCard, Check, Sparkles, Mail, ShieldCheck, Zap, Globe } from "lucide-react";
import { SUBSCRIPTION_PLANS, SubscriptionStatusInfo, formatPrice } from "@/lib/subscription";

interface Subscription {
  plan: string;
  status: string;
  startDate: string;
  endDate: string | null;
  graceEndsAt: string | null;
  autoRenew: boolean;
}

interface BillingEntry {
  id: string;
  plan: string;
  amount: number;
  status: string;
  paymentId: string | null;
  description: string | null;
  createdAt: string;
}

export default function BillingPage() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [subInfo, setSubInfo] = useState<SubscriptionStatusInfo | null>(null);
  const [history, setHistory] = useState<BillingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("YEARLY");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");

  async function loadData() {
    try {
      const [subRes, historyRes] = await Promise.all([
        fetch("/api/subscription"),
        fetch("/api/billing/history"),
      ]);

      const subData = await subRes.json();
      const historyData = await historyRes.json();

      setSubscription(subData.subscription);
      setSubInfo(subData.info);
      if (subData.info?.currency) {
        setCurrency(subData.info.currency);
      }
      setHistory(historyData);
    } catch {
      toast.error("Failed to load billing data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Automatic Geo & Timezone Auto-Detection
    try {
      const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const isIndiaTimeZone =
        userTimeZone.includes("Kolkata") ||
        userTimeZone.includes("Calcutta") ||
        userTimeZone.includes("Asia/Colombo");

      if (!isIndiaTimeZone) {
        setCurrency("USD");
      }
    } catch {
      // Default to INR if timezone detection fails
    }

    loadData();
  }, []);

  async function changePlan(planKey: string) {
    setSaving(planKey);
    try {
      const res = await fetch("/api/subscription", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planKey,
          status: "ACTIVE",
          billingCycle,
          paymentId: "manual-activation",
        }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(payload.error || "Failed to update plan");
      }

      toast.success(`Plan upgraded to ${SUBSCRIPTION_PLANS[planKey]?.label ?? planKey}!`);
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update plan");
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 max-w-6xl mx-auto pb-12">
      {/* Page Title & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Billing & Subscription</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-primary/10 text-primary border border-primary/20 flex items-center gap-1">
              <Globe className="size-3" />
              <span>{currency === "USD" ? "International (USD $)" : "India Plans (INR ₹)"}</span>
            </span>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Select a plan tailored for your restaurant operations.
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex items-center bg-muted/60 p-1 rounded-2xl border border-border/60 self-start md:self-auto">
          <button
            onClick={() => setBillingCycle("MONTHLY")}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                billingCycle === "MONTHLY"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle("YEARLY")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                billingCycle === "YEARLY"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Yearly</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-black font-extrabold uppercase">
                2 Mo Free
              </span>
            </button>
          </div>
        </div>

      {/* Current Plan Overview Card */}
      <section className="rounded-2xl border border-border/80 bg-gradient-to-r from-card via-card to-primary/5 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <CreditCard className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-muted-foreground">Active Subscription</p>
                {subInfo?.isTrial && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                    14-Day Free Trial
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-foreground">
                {subInfo?.plan ?? "Starter Plan"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Max Tables: <strong>{subInfo?.maxTables === 9999 ? "Unlimited" : subInfo?.maxTables}</strong> · Max Devices: <strong>{subInfo?.maxDevices}</strong>
                {subInfo?.isTrial && ` · ${subInfo.trialDaysLeft} days remaining in trial`}
                {subInfo?.endDate && !subInfo.isTrial && ` · Renews ${new Date(subInfo.endDate).toLocaleDateString("en-IN")}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 self-start sm:self-auto">
            <ShieldCheck className="size-4" />
            <span>No Credit Card Required for Trial</span>
          </div>
        </div>
      </section>

      {/* Subscription Pricing Grid */}
      <section className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {Object.values(SUBSCRIPTION_PLANS).map((plan) => {
          const currentPlanKey = (subscription?.plan || subInfo?.plan || "").toUpperCase();
          const isCurrentPlan = currentPlanKey.includes(plan.key) && !subInfo?.isTrial;
          const priceObj = currency === "USD" ? plan.priceUSD : plan.priceINR;
          const price = billingCycle === "YEARLY" ? priceObj.yearly : priceObj.monthly;
          const perMonthEquiv = billingCycle === "YEARLY" ? (currency === "USD" ? (priceObj.yearly / 12).toFixed(2) : Math.round(priceObj.yearly / 12)) : price;

          return (
            <div
              key={plan.key}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 transition-all duration-200 ${
                plan.popular
                  ? "border-primary/50 bg-gradient-to-b from-card via-card to-primary/5 shadow-xl ring-2 ring-primary/20"
                  : "border-border/80 bg-card/80 hover:border-primary/30 shadow-sm"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow-md flex items-center gap-1">
                  <Sparkles className="size-3" />
                  Most Popular
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">{plan.label}</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-black text-foreground">{formatPrice(price, currency)}</span>
                    <span className="text-xs text-muted-foreground font-medium">
                      /{billingCycle === "YEARLY" ? "year" : "month"}
                    </span>
                  </div>
                  {billingCycle === "YEARLY" && (
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                      Equivalent to {formatPrice(Number(perMonthEquiv), currency)}/month (2 Months Free)
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-border/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Zap className="size-3.5 text-primary shrink-0" />
                    <span>
                      {plan.maxTables === 9999 ? "Unlimited" : `Up to ${plan.maxTables}`} Table QR Codes
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Zap className="size-3.5 text-primary shrink-0" />
                    <span>
                      {plan.maxDevices} Concurrent Device{plan.maxDevices > 1 ? "s" : ""}
                    </span>
                  </div>

                  {plan.features.map((feat) => (
                    <div key={feat} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6">
                <button
                  onClick={() => changePlan(plan.key)}
                  disabled={saving !== null || isCurrentPlan}
                  className={`w-full py-2.5 px-4 rounded-2xl text-xs font-bold transition-all duration-200 shadow-sm ${
                    isCurrentPlan
                      ? "bg-muted text-muted-foreground border border-border/60"
                      : plan.popular
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                      : "bg-foreground text-background hover:bg-foreground/90"
                  } disabled:opacity-50`}
                >
                  {isCurrentPlan ? "Current Active Plan" : saving === plan.key ? "Updating..." : `Subscribe to ${plan.label}`}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Custom Plan Contact Banner */}
      <section className="rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-purple-500/10 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shrink-0">
              <Mail className="size-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-foreground">Need a Custom Enterprise Plan?</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                For large restaurant chains, custom device counts, or multi-location setups, contact our team directly.
              </p>
            </div>
          </div>

          <a
            href="mailto:supportdinova@gmail.com?subject=Custom%20Enterprise%20Plan%20Inquiry%20-%20DINOVA"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-foreground text-background font-bold text-xs hover:bg-foreground/90 transition-all shadow-sm shrink-0"
          >
            <Mail className="size-3.5" />
            <span>Contact supportdinova@gmail.com</span>
          </a>
        </div>
      </section>

      {/* Billing History Section */}
      <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-base text-foreground">Billing History</h2>
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">No billing entries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border/60">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Plan</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {history.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/30">
                    <td className="py-3 font-medium">{new Date(entry.createdAt).toLocaleDateString("en-IN")}</td>
                    <td className="py-3 font-bold">{entry.plan}</td>
                    <td className="py-3 font-semibold">₹{entry.amount}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">{entry.description || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
