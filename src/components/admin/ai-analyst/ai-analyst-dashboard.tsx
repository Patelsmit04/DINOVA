"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Brain, TrendingUp, ShoppingBag, Target, BarChart3,
  RefreshCw, AlertTriangle, Sparkles, ChevronDown, ChevronUp,
  MessageSquare, ArrowUpRight, ArrowDownRight, Minus, Loader2,
  Package, Users, Clock, Zap, CheckCircle2, XCircle, CircleDot,
  FileText, Send, X
} from "lucide-react";
import { toast } from "sonner";
import { PeriodSelector } from "./period-selector";

// ─── TYPES ──────────────────────────────────────────────────────────────────

interface SnapshotData {
  analyticsVersion: string;
  currency: string;
  period: { start: string; end: string; daysInPeriod: number; activeSalesDays: number; label: string };
  revenue: { totalRevenue: number; previousPeriodRevenue: number | null; revenueGrowthPercent: number | null; dailyAverageRevenue: number; revenueConcentration: number; dailyRevenue: { date: string; revenue: number }[]; highestRevenueDay: { date: string; revenue: number } | null; lowestRevenueDay: { date: string; revenue: number } | null };
  orders: { totalOrders: number; completedOrders: number; cancelledOrders: number; averageOrderValue: number; previousAOV: number | null; aovGrowthPercent: number | null; orderGrowthPercent: number | null; totalUnitsSold: number; highValueOrders: number; lowValueOrders: number };
  products: { products: any[]; totalProducts: number; activeProducts: number; starProducts: any[]; revenueDrivers: any[]; growthProducts: any[]; atRiskProducts: any[]; lowSellers: any[]; deadProducts: any[] };
  categories: { categories: any[]; topCategory: any; weakestCategory: any; concentrationIndex: number };
  dayOfWeek: { days: any[]; strongestDay: any; weakestDay: any };
  timeOfDay: { buckets: any[]; peakPeriod: any; weakPeriod: any };
  pairings: { topPairings: any[]; comboOpportunities: any[] };
  anomalies: { anomalies: any[]; hasRevenueAnomaly: boolean };
  targets: { targets: any[]; activeTargets: number } | null;
  forecast: { currentRunRate: number; projectedPeriodEnd: number; targetAttainmentProjection: number | null; confidence: string; forecastMethod: string; limitations: string[] } | null;
  customers: { available: boolean; totalIdentifiedCustomers: number; repeatCustomers: number; repeatRate: number; segments: any[]; dataLimitation: string | null } | null;
  salesChange: { revenueChangePercent: number; orderCountChangePercent: number; aovChangePercent: number; largestProductContributors: any[] } | null;
  dataQuality: { confidence: string; totalOrders: number; activeSalesDays: number; limitations: string[]; hasCostData: boolean; hasCustomerData: boolean };
  opportunities: any[];
}

interface AIResponse {
  executiveSummary: string;
  observations: { title: string; fact: string; interpretation: string; importance: string }[];
  strategies: { title: string; why: string; actions: string[]; risk: string; confidence: number }[];
  actionChecklist: { action: string; priority: string; effort: string; evidence: string }[];
  opportunities: { title: string; type: string; action: string; evidence: string; impact: string }[];
  limitations: string[];
  confidence: string;
}

type DashboardTab = "overview" | "products" | "timing" | "opportunities" | "actions";

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────────

export function AIAnalystDashboard({ plan = "Pro" }: { plan?: string }) {
  const [snapshot, setSnapshot] = useState<SnapshotData | null>(null);
  const [aiResponse, setAIResponse] = useState<AIResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAILoading] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [periodDays, setPeriodDays] = useState(30);
  const [askOpen, setAskOpen] = useState(false);
  const [askQuestion, setAskQuestion] = useState("");
  const [askAnswer, setAskAnswer] = useState<string | null>(null);
  const [askLoading, setAskLoading] = useState(false);
  const [meta, setMeta] = useState<{ provider: string; latencyMs: number; cached: boolean } | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = () => {
    setElapsedMs(0);
    timerRef.current = setInterval(() => setElapsedMs(prev => prev + 100), 100);
  };
  const stopTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const fetchSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ai-analyst/snapshot?days=${periodDays}`);
      if (!res.ok) throw new Error("Failed to fetch snapshot");
      const data = await res.json();
      setSnapshot(data);
    } catch (err) {
      toast.error("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  }, [periodDays]);

  const runAIAnalysis = useCallback(async () => {
    setAILoading(true);
    startTimer();
    try {
      const res = await fetch("/api/ai-analyst/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "DEEP", periodDays }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      const data = await res.json();
      setSnapshot(data.snapshot);
      setAIResponse(data.aiResponse);
      setMeta(data.meta);
    } catch {
      toast.error("AI analysis failed. Deterministic data is still available.");
    } finally {
      stopTimer();
      setAILoading(false);
    }
  }, [periodDays]);

  const askDINOVA = async () => {
    if (!askQuestion.trim()) return;
    setAskLoading(true);
    setAskAnswer(null);
    startTimer();
    try {
      const res = await fetch("/api/ai-analyst/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: askQuestion }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAskAnswer(data.answer);
    } catch {
      setAskAnswer("Unable to answer right now. Please try again later.");
    } finally {
      stopTimer();
      setAskLoading(false);
    }
  };

  useEffect(() => { fetchSnapshot(); }, [fetchSnapshot]);

  const fmt = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  const fmtPct = (v: number | null) => {
    if (v === null) return "N/A";
    return `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  };

  const confidenceColors: Record<string, string> = {
    HIGH_CONFIDENCE: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    STRONG: "text-blue-600 bg-blue-500/10 border-blue-500/20",
    USABLE: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    LIMITED: "text-orange-600 bg-orange-500/10 border-orange-500/20",
    INSUFFICIENT: "text-red-600 bg-red-500/10 border-red-500/20",
  };

  const GrowthIcon = ({ value }: { value: number | null }) => {
    if (value === null) return <Minus className="size-4 text-muted-foreground" />;
    if (value > 0) return <ArrowUpRight className="size-4 text-emerald-500" />;
    if (value < 0) return <ArrowDownRight className="size-4 text-red-500" />;
    return <Minus className="size-4 text-muted-foreground" />;
  };

  // ─── LOADING STATE ──────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="w-full space-y-6 animate-in fade-in duration-300">
        {/* Skeleton header */}
        <div className="flex items-center gap-3">
          <div className="size-12 sm:size-14 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="space-y-2">
            <div className="h-6 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-3 w-32 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
        {/* Skeleton tabs */}
        <div className="flex gap-2">
          {[120, 160, 100, 140, 130].map((w, i) => (
            <div key={i} style={{ width: w }} className="h-10 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
        {/* Skeleton KPI cards */}
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-4 space-y-3 animate-pulse">
              <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-7 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
        {/* Skeleton chart */}
        <div className="rounded-3xl border-2 border-slate-200 dark:border-slate-800 p-6 animate-pulse">
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800 mb-4" />
          <div className="flex items-end gap-1 h-40">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="flex-1 rounded-t bg-slate-200 dark:bg-slate-800" style={{ height: `${30 + Math.random() * 70}%` }} />
            ))}
          </div>
        </div>
        {/* Loading indicator */}
        <div className="flex items-center justify-center gap-2 py-4">
          <div className="relative size-10">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 animate-spin opacity-25" />
            <div className="absolute inset-1.5 rounded-full bg-background flex items-center justify-center">
              <Brain className="size-4 text-violet-500 animate-pulse" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground font-medium">Loading Analytics Engine...</p>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="w-full text-center py-20">
        <AlertTriangle className="size-10 text-amber-500 mx-auto mb-3" />
        <p className="text-muted-foreground">Unable to load analytics data. Please try again.</p>
        <button onClick={fetchSnapshot} className="mt-4 px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 transition-colors">
          Retry
        </button>
      </div>
    );
  }

  const s = snapshot;
  const dq = s.dataQuality;

  // ─── RENDER ─────────────────────────────────────────────────────────────

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-500">
      {/* ─── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-12 sm:size-14 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-400/80 dark:border-slate-700 p-2 flex items-center justify-center shadow-md shadow-violet-500/10 overflow-hidden shrink-0 aspect-square">
            <img
              src="/DINOVAAIpng.png"
              alt="DINOVA AI Analyst"
              className="size-full object-contain dark:invert transition-transform hover:scale-105 duration-300"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">DINOVA AI Analyst</h1>
              {plan === "Enterprise" ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  ENTERPRISE
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                  PRO
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Restaurant Intelligence · v{s.analyticsVersion}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:flex-initial">
              <PeriodSelector value={periodDays} onChange={setPeriodDays} />
            </div>
            <button
              onClick={fetchSnapshot}
              title="Refresh Data"
              className="h-9 w-9 shrink-0 rounded-xl border-2 border-slate-400/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-accent transition-colors flex items-center justify-center shadow-xs cursor-pointer"
            >
              <RefreshCw className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <button
              onClick={runAIAnalysis}
              disabled={aiLoading}
              className="h-9 px-3 sm:px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-1.5 shadow-lg shadow-violet-500/20 cursor-pointer"
            >
              {aiLoading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {aiLoading ? `Analyzing... ${(elapsedMs / 1000).toFixed(1)}s` : "AI Analysis"}
            </button>

            <button
              onClick={() => setAskOpen(true)}
              className="h-9 px-3 sm:px-4 rounded-xl border-2 border-violet-500/60 text-violet-700 dark:text-violet-300 bg-violet-50/40 dark:bg-violet-950/30 text-xs sm:text-sm font-semibold hover:bg-violet-500/15 transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <MessageSquare className="size-4" />
              Ask AI
            </button>
          </div>
        </div>
      </div>

      {/* ─── PRO PLAN UPGRADE BANNER ──────────────────────────────────────── */}
      {plan === "Pro" && (
        <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-violet-500/15 flex items-center justify-center shrink-0">
              <Sparkles className="size-4 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">Pro Plan Active</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/10 text-violet-600 font-semibold border border-violet-500/20">Basic AI Included</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Unlock unlimited AI Deep Analysis, automated monthly reports &amp; pricing simulations with Enterprise.
              </p>
            </div>
          </div>
          <a
            href="/admin/billing"
            className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs hover:opacity-90 transition-opacity text-center shrink-0"
          >
            Upgrade to Enterprise
          </a>
        </div>
      )}

      {/* ─── DATA QUALITY INDICATOR ──────────────────────────────────────── */}
      <div className={`flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl border flex-wrap ${confidenceColors[dq.confidence] || confidenceColors.USABLE}`}>
        <CircleDot className="size-3.5 sm:size-4 shrink-0" />
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">{dq.confidence.replace("_", " ")}</span>
        <span className="text-[10px] sm:text-xs opacity-80">{dq.totalOrders} orders · {dq.activeSalesDays} days</span>
        {dq.limitations.length > 0 && (
          <span className="text-[10px] opacity-60 hidden md:inline truncate max-w-[300px]">· {dq.limitations[0]}</span>
        )}
      </div>

      {/* ─── TAB NAVIGATION ──────────────────────────────────────────────── */}
      <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}>
        {([
          { key: "overview", label: "Overview", mobileLabel: "Overview", icon: BarChart3, badge: "Live" },
          { key: "products", label: "Menu Intelligence", mobileLabel: "Menu", icon: Package, badge: `${s.products.totalProducts || s.products.products.length} Items` },
          { key: "timing", label: "Day & Time", mobileLabel: "Timing", icon: Clock, badge: "Patterns" },
          { key: "opportunities", label: "Opportunities", mobileLabel: "Opps", icon: Zap, badge: `${s.opportunities?.length || 3} Opps` },
          { key: "actions", label: "Action Center", mobileLabel: "Actions", icon: CheckCircle2, badge: "Playbook" },
        ] as const).map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-[11px] sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer select-none ${
              activeTab === tab.key
                ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white border-2 border-violet-600 shadow-lg shadow-violet-500/25"
                : "border-2 border-slate-400/80 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-violet-600 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/40 shadow-xs hover:shadow-sm"
            }`}
          >
            <tab.icon className={`size-3.5 sm:size-4 ${activeTab === tab.key ? "text-white" : "text-violet-600 dark:text-violet-400"}`} />
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.mobileLabel}</span>
            <span className={`text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-bold tracking-tight hidden min-[375px]:inline ${
              activeTab === tab.key
                ? "bg-white/20 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600"
            }`}>
              {tab.badge}
            </span>
          </button>
        ))}
      </div>

      {/* ─── KPI CARDS ───────────────────────────────────────────────────── */}
      <div className="grid gap-2 sm:gap-3 grid-cols-2 lg:grid-cols-4">
        <KPICard label="Revenue" value={fmt(s.revenue.totalRevenue)} growth={s.revenue.revenueGrowthPercent} icon={TrendingUp} color="emerald" sub={`Daily avg: ${fmt(s.revenue.dailyAverageRevenue)}`} />
        <KPICard label="Orders" value={String(s.orders.completedOrders)} growth={s.orders.orderGrowthPercent} icon={ShoppingBag} color="blue" sub={`${s.orders.cancelledOrders} cancelled`} />
        <KPICard label="Avg Order Value" value={fmt(s.orders.averageOrderValue)} growth={s.orders.aovGrowthPercent} icon={BarChart3} color="violet" sub={`${s.orders.totalUnitsSold} units sold`} />
        <KPICard
          label={s.targets?.targets[0] ? "Target Progress" : "Units Sold"}
          value={s.targets?.targets[0] ? `${s.targets.targets[0].achievementPercent.toFixed(0)}%` : String(s.orders.totalUnitsSold)}
          growth={s.targets?.targets[0] ? (s.targets.targets[0].onTrack ? 1 : -1) : null}
          icon={Target}
          color="amber"
          sub={s.targets?.targets[0] ? (s.targets.targets[0].onTrack ? "On Track" : "Behind") : `${s.orders.highValueOrders} high-value`}
        />
      </div>

      {/* ─── AI EXECUTIVE SUMMARY ────────────────────────────────────────── */}
      {aiResponse && (
        <div className="rounded-3xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/5 via-fuchsia-500/3 to-transparent overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex">
            {/* Premium violet accent stripe */}
            <div className="w-1.5 bg-gradient-to-b from-violet-500 to-fuchsia-500 shrink-0" />
            <div className="flex-1 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Sparkles className="size-5 text-violet-500" />
                <h2 className="font-bold text-lg">AI Executive Summary</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 font-bold border border-violet-500/20">Powered by AI</span>
                {meta && (
                  <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                    ⚡ {meta.cached ? "Cached" : meta.provider} · {(meta.latencyMs / 1000).toFixed(1)}s
                  </span>
                )}
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">{aiResponse.executiveSummary}</p>

              {/* Observations */}
              {aiResponse.observations.length > 0 && (
                <div className="space-y-2">
                  {aiResponse.observations.slice(0, 4).map((obs, i) => (
                    <div key={i} className="rounded-2xl bg-card/80 border border-border/40 p-3.5 space-y-1.5 hover:border-violet-500/30 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-muted-foreground w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">{i + 1}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${obs.importance === "HIGH" ? "bg-red-500/10 text-red-600 border border-red-500/20" : obs.importance === "MEDIUM" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" : "bg-blue-500/10 text-blue-600 border border-blue-500/20"}`}>
                          {obs.importance}
                        </span>
                        <span className="font-semibold text-sm">{obs.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground pl-7"><strong className="text-foreground/70">FACT:</strong> {obs.fact}</p>
                      <p className="text-xs text-foreground/80 pl-7"><strong className="text-foreground/70">INSIGHT:</strong> {obs.interpretation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB CONTENT ─────────────────────────────────────────────────── */}
      <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
        {activeTab === "overview" && <OverviewTab snapshot={s} aiResponse={aiResponse} fmt={fmt} fmtPct={fmtPct} />}
        {activeTab === "products" && <ProductsTab snapshot={s} fmt={fmt} fmtPct={fmtPct} />}
        {activeTab === "timing" && <TimingTab snapshot={s} fmt={fmt} />}
        {activeTab === "opportunities" && <OpportunitiesTab snapshot={s} aiResponse={aiResponse} fmt={fmt} />}
        {activeTab === "actions" && <ActionsTab aiResponse={aiResponse} />}
      </div>

      {/* ─── DATA LIMITATIONS ────────────────────────────────────────────── */}
      {dq.limitations.length > 0 && (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h3 className="text-sm font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2 mb-2">
            <AlertTriangle className="size-4" />
            Data Limitations
          </h3>
          <ul className="space-y-1">
            {dq.limitations.map((l, i) => (
              <li key={i} className="text-xs text-muted-foreground">• {l}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ─── ASK DINOVA MODAL ────────────────────────────────────────────── */}
      {askOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4" onClick={() => setAskOpen(false)}>
          <div className="w-full sm:max-w-2xl bg-card rounded-t-3xl sm:rounded-3xl border border-border/60 shadow-2xl p-4 sm:p-6 space-y-4 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-10 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-400/80 dark:border-slate-700 p-1.5 flex items-center justify-center overflow-hidden shrink-0 shadow-xs aspect-square">
                  <img src="/DINOVAAIpng.png" alt="DINOVA AI Analyst" className="size-full object-contain dark:invert" />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg">Ask DINOVA Analyst</h3>
                  <p className="text-[11px] text-muted-foreground">Advanced Conversational Intelligence & Growth Advisory</p>
                </div>
              </div>
              <button onClick={() => setAskOpen(false)} className="p-1.5 rounded-lg hover:bg-accent cursor-pointer"><X className="size-4" /></button>
            </div>

            <div className="flex flex-wrap gap-2">
              {["Why did sales change?", "What should I promote?", "Which products to bundle?", "How to increase AOV?"].map(q => (
                <button
                  key={q}
                  onClick={() => setAskQuestion(q)}
                  className="text-xs px-3 py-1.5 rounded-xl border-2 border-slate-400/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold hover:border-violet-600 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/40 transition-all cursor-pointer shadow-xs"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={askQuestion}
                onChange={e => setAskQuestion(e.target.value)}
                onKeyDown={e => e.key === "Enter" && askDINOVA()}
                placeholder="Ask anything about your restaurant..."
                className="flex-1 h-10 px-4 rounded-xl border-2 border-slate-400/80 dark:border-slate-700 bg-background text-sm font-medium focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
              />
              <button
                onClick={askDINOVA}
                disabled={askLoading || !askQuestion.trim()}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-medium disabled:opacity-60 hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-violet-500/20"
              >
                {askLoading ? <><Loader2 className="size-4 animate-spin" /><span className="text-xs font-mono">{(elapsedMs / 1000).toFixed(1)}s</span></> : <Send className="size-4" />}
              </button>
            </div>

            {/* Skeleton loader while AI is thinking */}
            {askLoading && !askAnswer && (
              <div className="rounded-2xl border-2 border-violet-500/20 p-4 sm:p-5 space-y-3 animate-pulse">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="size-4 text-violet-500 animate-pulse" />
                  <span className="text-xs text-violet-600 dark:text-violet-400 font-semibold">DINOVA AI is analyzing your question...</span>
                </div>
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800 mt-2" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            )}

            {askAnswer && (
              <div className="rounded-2xl bg-card border-2 border-violet-500/40 p-4 sm:p-5 max-h-[500px] overflow-y-auto shadow-sm animate-in fade-in duration-300">
                <FormattedAnalysis content={askAnswer} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── KPI CARD ───────────────────────────────────────────────────────────────

function KPICard({ label, value, growth, icon: Icon, color, sub }: {
  label: string; value: string; growth: number | null;
  icon: React.ComponentType<{ className?: string }>;
  color: "emerald" | "blue" | "violet" | "amber";
  sub?: string;
}) {
  const colors = {
    emerald: "from-emerald-500/10 to-emerald-600/5 border-2 border-emerald-500/40 dark:border-emerald-500/30 shadow-xs hover:shadow-md hover:border-emerald-500/60",
    blue: "from-blue-500/10 to-blue-600/5 border-2 border-blue-500/40 dark:border-blue-500/30 shadow-xs hover:shadow-md hover:border-blue-500/60",
    violet: "from-violet-500/10 to-violet-600/5 border-2 border-violet-500/40 dark:border-violet-500/30 shadow-xs hover:shadow-md hover:border-violet-500/60",
    amber: "from-amber-500/10 to-amber-600/5 border-2 border-amber-500/40 dark:border-amber-500/30 shadow-xs hover:shadow-md hover:border-amber-500/60",
  };
  const iconColors = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    blue: "text-blue-600 dark:text-blue-400",
    violet: "text-violet-600 dark:text-violet-400",
    amber: "text-amber-600 dark:text-amber-400",
  };
  const iconBg = {
    emerald: "bg-emerald-500/10",
    blue: "bg-blue-500/10",
    violet: "bg-violet-500/10",
    amber: "bg-amber-500/10",
  };

  return (
    <div className={`rounded-2xl bg-card border bg-gradient-to-br ${colors[color]} p-3 sm:p-4 space-y-1 sm:space-y-2 transition-all duration-200 hover:scale-[1.02] cursor-default`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">{label}</span>
        <div className={`size-6 sm:size-7 rounded-lg ${iconBg[color]} flex items-center justify-center`}>
          <Icon className={`size-3 sm:size-3.5 shrink-0 ${iconColors[color]}`} />
        </div>
      </div>
      <p className="text-lg sm:text-2xl font-bold font-mono tracking-tight truncate">{value}</p>
      <div className="flex items-center justify-between gap-1">
        {growth !== null ? (
          <div className="flex items-center gap-1">
            {growth > 0 ? <ArrowUpRight className="size-3.5 text-emerald-500" /> : growth < 0 ? <ArrowDownRight className="size-3.5 text-red-500" /> : <Minus className="size-3.5 text-muted-foreground" />}
            <span className={`text-xs font-semibold ${growth > 0 ? "text-emerald-600" : growth < 0 ? "text-red-600" : "text-muted-foreground"}`}>
              {growth > 0 ? "+" : ""}{typeof growth === "number" ? growth.toFixed(1) : growth}%
            </span>
            <span className="text-[10px] text-muted-foreground hidden min-[400px]:inline">vs prev</span>
          </div>
        ) : <div />}
        {sub && <span className="text-[10px] text-muted-foreground truncate">{sub}</span>}
      </div>
    </div>
  );
}

// ─── OVERVIEW TAB ───────────────────────────────────────────────────────────

function OverviewTab({ snapshot: s, aiResponse, fmt, fmtPct }: { snapshot: SnapshotData; aiResponse: AIResponse | null; fmt: (v: number) => string; fmtPct: (v: number | null) => string }) {
  const maxRev = Math.max(...s.revenue.dailyRevenue.map(d => d.revenue), 1);

  return (
    <div className="space-y-6">
      {/* Revenue Trend Chart */}
      <div className="rounded-3xl border border-border/60 bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <TrendingUp className="size-4 text-emerald-500" /> Revenue Trend
          </h3>
          <span className="text-xs text-muted-foreground font-mono">
            {s.revenue.dailyRevenue.filter(d => d.revenue > 0).length} active sales days
          </span>
        </div>
        {s.revenue.dailyRevenue.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-end gap-[2px] sm:gap-1 h-40 sm:h-48 border-b border-border/40 pb-1">
              {s.revenue.dailyRevenue.map((d, i) => {
                const heightPct = Math.max(d.revenue > 0 ? 8 : 2, (d.revenue / maxRev) * 100);
                const hasRev = d.revenue > 0;
                return (
                  <div key={i} className="flex-1 min-w-[3px] h-full flex items-end group relative">
                    <div
                      className={`w-full rounded-t-sm transition-all duration-200 cursor-pointer ${
                        hasRev
                          ? "bg-gradient-to-t from-emerald-600 to-emerald-400 group-hover:from-emerald-500 group-hover:to-emerald-300 shadow-xs shadow-emerald-500/20"
                          : "bg-muted/40 group-hover:bg-muted/70"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center pointer-events-none z-30">
                      <div className="bg-popover text-popover-foreground text-[11px] font-medium py-1 px-2 rounded-lg shadow-lg border border-border whitespace-nowrap">
                        <p className="font-bold">{fmt(d.revenue)}</p>
                        <p className="text-[10px] text-muted-foreground">{d.date}</p>
                      </div>
                      <div className="w-1.5 h-1.5 bg-popover border-r border-b border-border rotate-45 -mt-1" />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground pt-1">
              <span>{s.revenue.dailyRevenue[0]?.date || ""}</span>
              <span>{s.revenue.dailyRevenue[s.revenue.dailyRevenue.length - 1]?.date || ""}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">No revenue data for this period</p>
        )}
      </div>

      {/* Sales Change Decomposition */}
      {s.salesChange && (
        <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <BarChart3 className="size-4 text-blue-500" /> Why Sales Changed
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className={`text-lg font-bold font-mono ${s.salesChange.revenueChangePercent >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {fmtPct(s.salesChange.revenueChangePercent)}
              </p>
            </div>
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">Orders</p>
              <p className={`text-lg font-bold font-mono ${s.salesChange.orderCountChangePercent >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {fmtPct(s.salesChange.orderCountChangePercent)}
              </p>
            </div>
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">AOV</p>
              <p className={`text-lg font-bold font-mono ${s.salesChange.aovChangePercent >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {fmtPct(s.salesChange.aovChangePercent)}
              </p>
            </div>
          </div>
          {s.salesChange.largestProductContributors.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">Top Product Contributors</p>
              {s.salesChange.largestProductContributors.slice(0, 3).map((p, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                  <span className="text-sm truncate">{p.name}</span>
                  <span className={`text-sm font-mono font-semibold ${p.revenueChange >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {p.revenueChange >= 0 ? "+" : ""}{fmt(p.revenueChange)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Forecast */}
      {s.forecast && (
        <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Target className="size-4 text-amber-500" /> Forecast & Target
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">Daily Run Rate</p>
              <p className="text-base font-bold font-mono">{fmt(s.forecast.currentRunRate)}</p>
            </div>
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">Projected</p>
              <p className="text-base font-bold font-mono">{fmt(s.forecast.projectedPeriodEnd)}</p>
            </div>
            {s.forecast.targetAttainmentProjection !== null && (
              <div className="rounded-2xl bg-background p-3">
                <p className="text-xs text-muted-foreground">Target Attainment</p>
                <p className={`text-base font-bold font-mono ${s.forecast.targetAttainmentProjection >= 100 ? "text-emerald-600" : "text-amber-600"}`}>
                  {s.forecast.targetAttainmentProjection.toFixed(0)}%
                </p>
              </div>
            )}
            <div className="rounded-2xl bg-background p-3">
              <p className="text-xs text-muted-foreground">Method</p>
              <p className="text-xs font-medium">{s.forecast.forecastMethod.replace("_", " ")}</p>
            </div>
          </div>
          {s.forecast.limitations.length > 0 && (
            <p className="text-xs text-muted-foreground italic">{s.forecast.limitations[0]}</p>
          )}
        </div>
      )}

      {/* AI Strategies */}
      {aiResponse && (aiResponse.strategies || []).filter(strat => strat.title?.trim() || strat.why?.trim()).length > 0 && (
        <div className="rounded-3xl border border-violet-500/20 bg-violet-500/5 p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Sparkles className="size-4 text-violet-500" /> AI Growth Strategies
          </h3>
          {(aiResponse.strategies || []).filter(strat => strat.title?.trim() || strat.why?.trim()).map((strat, i) => (
            <div key={i} className="rounded-2xl bg-card border border-border/60 p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-foreground">{strat.title}</h4>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 font-bold">
                  {Math.round(strat.confidence * 100)}% Confidence
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{strat.why}</p>
              {strat.actions && strat.actions.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {strat.actions.map((a, j) => (
                    <li key={j} className="text-xs text-foreground/85 flex items-start gap-2">
                      <span className="text-violet-500 font-bold mt-0.5 shrink-0">•</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              )}
              {strat.risk && (
                <p className="text-xs text-amber-600 dark:text-amber-400 pt-1">
                  <strong>Risk Assessment:</strong> {strat.risk}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── PRODUCTS TAB ───────────────────────────────────────────────────────────

function ProductsTab({ snapshot: s, fmt, fmtPct }: { snapshot: SnapshotData; fmt: (v: number) => string; fmtPct: (v: number | null) => string }) {
  const classColors: Record<string, string> = {
    STAR: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
    REVENUE_DRIVER: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    GROWTH: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    STABLE: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
    EMERGING: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
    AT_RISK: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
    LOW_SELLER: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    DEAD: "bg-red-900/10 text-red-800 dark:text-red-300 border-red-900/20",
  };

  return (
    <div className="space-y-6">
      {/* Classification Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Stars", count: s.products.starProducts.length, color: "text-yellow-600", bg: "bg-yellow-500/10", border: "border-yellow-500/30" },
          { label: "Revenue Drivers", count: s.products.revenueDrivers.length, color: "text-emerald-600", bg: "bg-emerald-500/10", border: "border-emerald-500/30" },
          { label: "Growth", count: s.products.growthProducts.length, color: "text-blue-600", bg: "bg-blue-500/10", border: "border-blue-500/30" },
          { label: "At Risk", count: s.products.atRiskProducts.length, color: "text-orange-600", bg: "bg-orange-500/10", border: "border-orange-500/30" },
        ].map(item => (
          <div key={item.label} className={`rounded-2xl ${item.bg} border-2 ${item.border} p-3 text-center hover:scale-[1.02] transition-transform`}>
            <p className={`text-2xl font-bold ${item.color}`}>{item.count}</p>
            <p className="text-xs text-muted-foreground font-medium">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Product Table */}
      <div className="rounded-3xl border-2 border-slate-300/60 dark:border-slate-700/60 bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60">
                <th className="text-left p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground w-8">#</th>
                <th className="text-left p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Product</th>
                <th className="text-right p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Revenue</th>
                <th className="text-right p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground hidden sm:table-cell">Units</th>
                <th className="text-right p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground hidden sm:table-cell">Share</th>
                <th className="text-right p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground hidden sm:table-cell">Growth</th>
                <th className="text-center p-2 sm:p-3 font-bold text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Class</th>
              </tr>
            </thead>
            <tbody>
              {s.products.products.slice(0, 20).map((p, i) => (
                <tr key={i} className={`border-b border-border/20 hover:bg-violet-500/5 transition-colors ${i % 2 === 0 ? "bg-transparent" : "bg-slate-50/50 dark:bg-slate-900/30"}`}>
                  <td className="p-2 sm:p-3">
                    <span className="text-[10px] font-bold text-muted-foreground w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 inline-flex items-center justify-center">{i + 1}</span>
                  </td>
                  <td className="p-2 sm:p-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt="" className="size-6 sm:size-8 rounded-lg object-cover hidden sm:block" />
                      ) : (
                        <div className="size-6 sm:size-8 rounded-lg bg-accent items-center justify-center hidden sm:flex">
                          <Package className="size-3 sm:size-3.5 text-muted-foreground" />
                        </div>
                      )}
                      <span className="font-medium truncate max-w-[80px] sm:max-w-[150px] text-xs sm:text-sm">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-2 sm:p-3 text-right font-mono font-semibold text-xs sm:text-sm">{fmt(p.revenue)}</td>
                  <td className="p-2 sm:p-3 text-right font-mono hidden sm:table-cell">{p.unitsSold}</td>
                  <td className="p-2 sm:p-3 text-right font-mono hidden sm:table-cell">{(p.revenueShare * 100).toFixed(1)}%</td>
                  <td className="p-2 sm:p-3 text-right hidden sm:table-cell">
                    <span className={`font-mono font-semibold ${p.revenueGrowthPercent === null ? "text-muted-foreground" : p.revenueGrowthPercent >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {fmtPct(p.revenueGrowthPercent)}
                    </span>
                  </td>
                  <td className="p-2 sm:p-3 text-center">
                    <span className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border ${classColors[p.classification] || classColors.STABLE}`}>
                      {p.classification.replace("_", " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Intelligence */}
      <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <BarChart3 className="size-4 text-blue-500" /> Category Intelligence
        </h3>
        <div className="space-y-2">
          {s.categories.categories.map((cat, i) => (
            <div key={i} className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs sm:text-sm font-medium w-20 sm:w-48 truncate shrink-0">{cat.categoryName}</span>
              <div className="flex-1 h-5 sm:h-6 bg-accent/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(2, cat.revenueShare * 100)}%` }}
                />
              </div>
              <span className="text-[10px] sm:text-xs font-mono text-muted-foreground w-10 sm:w-16 text-right hidden sm:block">{(cat.revenueShare * 100).toFixed(1)}%</span>
              <span className="text-[10px] sm:text-xs font-mono font-semibold w-14 sm:w-20 text-right shrink-0">{fmt(cat.revenue)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Pairings */}
      {s.pairings.topPairings.length > 0 && (
        <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Zap className="size-4 text-fuchsia-500" /> Top Product Pairings
          </h3>
          <div className="space-y-2">
            {s.pairings.topPairings.slice(0, 5).map((pair, i) => (
              <div key={i} className="flex items-center justify-between rounded-2xl bg-background p-3 border border-border/20">
                <div>
                  <span className="text-sm font-medium">{pair.productA.name}</span>
                  <span className="text-xs text-muted-foreground mx-2">+</span>
                  <span className="text-sm font-medium">{pair.productB.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{pair.coOccurrenceCount}× together</span>
                  <span className="font-mono font-semibold text-fuchsia-600">Lift: {pair.lift.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TIMING TAB ─────────────────────────────────────────────────────────────

function TimingTab({ snapshot: s, fmt }: { snapshot: SnapshotData; fmt: (v: number) => string }) {
  const maxDayRev = Math.max(...s.dayOfWeek.days.map(d => d.normalizedRevenue), 1);
  const maxBucketRev = Math.max(...s.timeOfDay.buckets.map(b => b.revenue), 1);

  return (
    <div className="space-y-6">
      {/* Day of Week */}
      <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <BarChart3 className="size-4 text-blue-500" /> Day-of-Week Performance
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {s.dayOfWeek.days.map((d, i) => {
            const isStrongest = s.dayOfWeek.strongestDay?.dayIndex === d.dayIndex;
            const isWeakest = s.dayOfWeek.weakestDay?.dayIndex === d.dayIndex;
            return (
              <div key={i} className="text-center space-y-2">
                <span className={`text-xs font-semibold ${isStrongest ? "text-emerald-600" : isWeakest ? "text-red-600" : "text-muted-foreground"}`}>
                  {d.day.slice(0, 3)}
                </span>
                <div className="h-24 sm:h-32 flex items-end justify-center">
                  <div
                    className={`w-full max-w-[32px] rounded-t-lg transition-all ${isStrongest ? "bg-gradient-to-t from-emerald-600 to-emerald-400" : isWeakest ? "bg-gradient-to-t from-red-500 to-red-400" : "bg-gradient-to-t from-blue-500 to-blue-400"}`}
                    style={{ height: `${Math.max(4, (d.normalizedRevenue / maxDayRev) * 100)}%` }}
                  />
                </div>
                <p className="text-[10px] font-mono text-muted-foreground">{fmt(d.normalizedRevenue)}</p>
                <p className="text-[10px] text-muted-foreground">{d.orders} orders</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Time of Day */}
      <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <Clock className="size-4 text-amber-500" /> Time-of-Day Performance
        </h3>
        <div className="space-y-3">
          {s.timeOfDay.buckets.filter(b => b.orders > 0).map((b, i) => {
            const isPeak = s.timeOfDay.peakPeriod?.bucket === b.bucket;
            const isWeak = s.timeOfDay.weakPeriod?.bucket === b.bucket;
            return (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${isPeak ? "text-emerald-600" : isWeak ? "text-red-600" : ""}`}>
                    {b.label} {isPeak ? "🔥" : isWeak ? "💤" : ""}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{b.orders} orders</span>
                    <span className="font-mono font-semibold">{fmt(b.revenue)}</span>
                  </div>
                </div>
                <div className="h-3 bg-accent/30 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isPeak ? "bg-gradient-to-r from-emerald-500 to-emerald-400" : isWeak ? "bg-gradient-to-r from-red-400 to-red-300" : "bg-gradient-to-r from-amber-500 to-amber-400"}`}
                    style={{ width: `${Math.max(2, (b.revenue / maxBucketRev) * 100)}%` }}
                  />
                </div>
                {b.topProducts.length > 0 && (
                  <p className="text-[10px] text-muted-foreground">
                    Top: {b.topProducts.map((tp: { name: string; revenue: number }) => tp.name).join(", ")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Anomalies */}
      {s.anomalies.anomalies.length > 0 && (
        <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2 text-amber-600">
            <AlertTriangle className="size-4" /> Anomalies Detected
          </h3>
          {s.anomalies.anomalies.slice(0, 5).map((a, i) => (
            <div key={i} className="flex items-start gap-3 rounded-2xl bg-card/80 border border-border/40 p-3">
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full mt-0.5 shrink-0 ${a.severity === "HIGH" ? "bg-red-500/10 text-red-600" : a.severity === "MEDIUM" ? "bg-amber-500/10 text-amber-600" : "bg-blue-500/10 text-blue-600"}`}>
                {a.severity}
              </span>
              <div>
                <p className="text-sm">{a.description}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{a.date} · {a.deviationPercent}% deviation</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── OPPORTUNITIES TAB ──────────────────────────────────────────────────────

function OpportunitiesTab({ snapshot: s, aiResponse, fmt }: { snapshot: SnapshotData; aiResponse: AIResponse | null; fmt: (v: number) => string }) {
  const allOpps = [
    ...s.opportunities,
    ...(aiResponse?.opportunities || []).map((o, i) => ({
      opportunityId: `ai-${i}`,
      title: o.title,
      type: o.type,
      estimatedImpact: 0,
      confidence: "USABLE",
      effort: o.impact === "HIGH" ? "LOW" : "MEDIUM",
      priorityScore: 0,
      evidence: o.evidence,
      recommendedAction: o.action,
      status: "IDENTIFIED",
    })),
  ];

  return (
    <div className="space-y-4">
      <h3 className="font-bold flex items-center gap-2">
        <Zap className="size-5 text-amber-500" /> Growth Opportunities
      </h3>
      {allOpps.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Zap className="size-10 mx-auto mb-3 opacity-30" />
          <p>No opportunities detected yet. Run AI Analysis for strategic insights.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {allOpps.map((opp, i) => (
            <div key={i} className="rounded-2xl border border-border/60 bg-card p-4 space-y-2 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 border border-violet-500/20">
                    {opp.type}
                  </span>
                  <h4 className="font-semibold text-sm">{opp.title}</h4>
                </div>
                {opp.estimatedImpact > 0 && (
                  <span className="text-xs font-mono font-semibold text-emerald-600 whitespace-nowrap">
                    +{fmt(opp.estimatedImpact)}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{opp.evidence}</p>
              <p className="text-xs text-foreground/80">→ {opp.recommendedAction}</p>
            </div>
          ))}
        </div>
      )}

      {/* Customer Intelligence */}
      {s.customers?.available && (
        <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Users className="size-4 text-blue-500" /> Customer Intelligence
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-background p-3">
              <p className="text-lg font-bold">{s.customers.totalIdentifiedCustomers}</p>
              <p className="text-xs text-muted-foreground">Customers</p>
            </div>
            <div className="rounded-2xl bg-background p-3">
              <p className="text-lg font-bold">{s.customers.repeatCustomers}</p>
              <p className="text-xs text-muted-foreground">Repeat</p>
            </div>
            <div className="rounded-2xl bg-background p-3">
              <p className="text-lg font-bold">{s.customers.repeatRate.toFixed(0)}%</p>
              <p className="text-xs text-muted-foreground">Repeat Rate</p>
            </div>
          </div>
          {s.customers.segments.length > 0 && (
            <div className="space-y-1.5">
              {s.customers.segments.map((seg, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-1 border-b border-border/20 last:border-0">
                  <span className="font-medium">{seg.segment}</span>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{seg.count} customers</span>
                    <span className="font-mono">{(seg.revenueShare * 100).toFixed(0)}% revenue</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {s.customers.dataLimitation && (
            <p className="text-xs text-amber-600 italic">{s.customers.dataLimitation}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── ACTIONS TAB ────────────────────────────────────────────────────────────

function ActionsTab({ aiResponse }: { aiResponse: AIResponse | null }) {
  const actions = aiResponse?.actionChecklist || [];
  const [completed, setCompleted] = useState<Set<number>>(new Set());

  const toggleAction = (idx: number) => {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const completedCount = completed.size;
  const totalCount = actions.length;
  const progressPct = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="font-bold flex items-center gap-2">
          <CheckCircle2 className="size-5 text-emerald-500" /> Action Checklist &amp; Playbook
        </h3>
        {actions.length > 0 && (
          <span className="text-xs font-semibold text-muted-foreground">
            {completedCount} of {totalCount} completed ({progressPct.toFixed(0)}%)
          </span>
        )}
      </div>

      {actions.length > 0 && (
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {actions.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <CheckCircle2 className="size-10 mx-auto mb-3 opacity-30" />
          <p>Run AI Analysis to generate your tailored restaurant action checklist.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {actions.map((action, i) => {
            const isCompleted = completed.has(i);
            return (
              <div
                key={i}
                onClick={() => toggleAction(i)}
                className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 sm:p-4 transition-all duration-200 cursor-pointer ${
                  isCompleted
                    ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/10 opacity-80"
                    : "border-slate-200 dark:border-slate-800 bg-card hover:border-violet-500/40 hover:shadow-xs"
                }`}
              >
                <button
                  type="button"
                  className={`mt-0.5 size-5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isCompleted
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : "border-slate-400 dark:border-slate-600 hover:border-violet-500"
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="size-3.5" /> : <span className="text-[10px] font-bold text-muted-foreground">{i + 1}</span>}
                </button>
                <div className="flex-1 space-y-1">
                  <p className={`text-sm font-medium leading-snug ${isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                    {action.action}
                  </p>
                  <p className="text-xs text-muted-foreground">{action.evidence}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${action.priority === "HIGH" ? "bg-red-500/10 text-red-600 border border-red-500/20" : action.priority === "MEDIUM" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" : "bg-blue-500/10 text-blue-600 border border-blue-500/20"}`}>
                      {action.priority} Priority
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${action.effort === "LOW" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : action.effort === "MEDIUM" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" : "bg-red-500/10 text-red-600 border border-red-500/20"}`}>
                      {action.effort} Effort
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ml-auto ${
                      isCompleted
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}>
                      {isCompleted ? "COMPLETED" : "TO DO"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Limitations */}
      {aiResponse && aiResponse.limitations.length > 0 && (
        <div className="rounded-2xl border border-border/40 bg-accent/20 p-4 space-y-2">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Analysis Limitations</h4>
          {aiResponse.limitations.map((l, i) => (
            <p key={i} className="text-xs text-muted-foreground">• {typeof l === "string" ? l : JSON.stringify(l)}</p>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── FORMATTED CONSULTING ANALYSIS RENDERER ─────────────────────────────────

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*.*?\*\*|\*.*?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index).replace(/\*\*/g, ""));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={match.index} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={match.index} className="italic text-muted-foreground">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex).replace(/\*\*/g, ""));
  }

  return parts.length > 0 ? parts : text.replace(/\*\*/g, "");
}

function FormattedAnalysis({ content }: { content: string }) {
  if (!content) return null;

  const sections = content.split(/\n\s*---\s*\n/).map(s => s.trim()).filter(Boolean);

  return (
    <div className="space-y-3.5 text-sm leading-relaxed">
      {sections.map((section, sIdx) => {
        const lines = section.split("\n").map(l => l.trim()).filter(Boolean);
        const firstLine = lines[0] || "";

        const isHeading =
          firstLine.startsWith("#") ||
          firstLine.startsWith("🎯") ||
          firstLine.startsWith("📊") ||
          firstLine.startsWith("🚀") ||
          firstLine.startsWith("💡") ||
          firstLine.startsWith("⏰") ||
          firstLine.startsWith("📈") ||
          firstLine.startsWith("🔥") ||
          firstLine.startsWith("⚡") ||
          firstLine.startsWith("✨") ||
          /^\d+[\.\)]\s*(🎯|📊|🚀|💡|⏰|📈|🔥|⚡|✨|[A-Z])/.test(firstLine) ||
          (firstLine.startsWith("**") && lines.length > 1);

        let emoji: string | null = null;
        let titleText: string = "";

        if (isHeading) {
          const cleanHeading = firstLine
            .replace(/^#{1,6}\s*/, "")
            .replace(/^\d+[\.\)]\s*/, "")
            .replace(/\*\*/g, "")
            .replace(/\*/g, "")
            .replace(/:\s*$/, "")
            .trim();

          const emojiRegex = /^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDE4F]|\uD83E[\uDD00-\uDDFF]|🎯|📊|🚀|💡|⏰|📈|🔥|⚡|✨|🏆)\s*/;
          const match = cleanHeading.match(emojiRegex);
          emoji = match ? match[1] : null;
          titleText = match ? cleanHeading.slice(match[0].length).trim() : cleanHeading;
        }

        const bodyLines = isHeading ? lines.slice(1) : lines;

        return (
          <div
            key={sIdx}
            className="rounded-2xl bg-card dark:bg-slate-900/90 border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-2xs transition-all hover:border-violet-500/40"
          >
            {isHeading && titleText && (
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-200/80 dark:border-slate-800/80">
                {emoji && (
                  <div className="size-7 rounded-xl bg-violet-500/10 dark:bg-violet-500/20 border border-violet-500/25 flex items-center justify-center text-sm shrink-0 shadow-2xs">
                    <span>{emoji}</span>
                  </div>
                )}
                <h4 className="text-xs sm:text-sm font-bold text-violet-700 dark:text-violet-300 tracking-tight">
                  {titleText}
                </h4>
              </div>
            )}
            <div className="space-y-2">
              {bodyLines.map((line, lIdx) => {
                const isBullet = line.startsWith("•") || line.startsWith("-") || line.startsWith("* ");
                const cleanLine = isBullet ? line.replace(/^[•\-\*]\s*/, "") : line;

                if (isBullet) {
                  return (
                    <div key={lIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <div className="mt-1.5 size-1.5 rounded-full bg-violet-500 shrink-0" />
                      <div className="flex-1 leading-snug">
                        {renderInlineMarkdown(cleanLine)}
                      </div>
                    </div>
                  );
                }

                return (
                  <p key={lIdx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {renderInlineMarkdown(line)}
                  </p>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

