"use client";

import { useState } from "react";
import { TrendingUp, Package, Trophy, BarChart3, Receipt, Utensils } from "lucide-react";

export type ProductStat = {
  id: string;
  name: string;
  revenue: number;
  orderCount: number;
  quantitySold: number;
  imageUrl?: string | null;
};

interface ProductAnalyticsClientProps {
  stats: ProductStat[];
}

export function ProductAnalyticsClient({ stats }: ProductAnalyticsClientProps) {
  const [activeTab, setActiveTab] = useState<"revenue" | "volume">("revenue");

  // Stable sorted copies for podium and pillar charts
  const sortedByRevenue = [...stats].sort((a, b) => b.revenue - a.revenue);
  const top1 = sortedByRevenue[0];
  const top2 = sortedByRevenue[1];
  const top3 = sortedByRevenue[2];

  // Sort data based on active tab for pillars
  const top10 = [...stats]
    .sort((a, b) => (activeTab === "revenue" ? b.revenue - a.revenue : b.quantitySold - a.quantitySold))
    .slice(0, 10);

  const maxValue = Math.max(...top10.map(s => (activeTab === "revenue" ? s.revenue : s.quantitySold)), 1);

  const formatCurrency = (val: number) => `₹${val.toLocaleString("en-IN")}`;

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Product & Sales Analytics</h1>
        <p className="text-muted-foreground mt-1">
          Detailed breakdown of your highest selling products and revenue insights.
        </p>
      </div>

      {/* Top 3 Podium (Hero Section with Food Images & Rank Badges) */}
      {sortedByRevenue.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          {/* #2 Runner Up */}
          {top2 && (
            <div className="order-2 md:order-1 rounded-3xl border bg-card/60 backdrop-blur p-4 sm:p-6 flex flex-col items-center justify-center text-center mt-0 md:mt-6 relative overflow-hidden group shadow-sm hover:shadow-md transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-slate-500/10 to-transparent opacity-50" />
              
              {/* Food Image with #2 Badge */}
              <div className="relative size-20 md:size-24 rounded-full mb-3.5 p-1 bg-gradient-to-br from-slate-300 via-slate-400 to-slate-600 dark:from-slate-600 dark:to-slate-800 shadow-md shrink-0">
                {top2.imageUrl ? (
                  <img
                    src={top2.imageUrl}
                    alt={top2.name}
                    className="size-full rounded-full object-cover border-2 border-background"
                  />
                ) : (
                  <div className="size-full rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 border-2 border-background">
                    <Utensils className="size-8 opacity-80" />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 size-7 rounded-full bg-slate-700 text-white font-black text-xs flex items-center justify-center shadow-md border-2 border-background">
                  #2
                </div>
              </div>

              <h3 className="font-semibold text-base line-clamp-1 text-foreground">{top2.name}</h3>
              <p className="text-sm font-semibold text-muted-foreground mt-1 font-mono">{formatCurrency(top2.revenue)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{top2.quantitySold} units sold</p>
            </div>
          )}

          {/* #1 Top Seller */}
          {top1 && (
            <div className="order-1 md:order-2 rounded-3xl border-2 border-amber-500/40 bg-gradient-to-b from-amber-500/10 via-card to-card p-4 sm:p-6 flex flex-col items-center justify-center text-center relative shadow-xl shadow-amber-500/10 transform transition-all hover:scale-[1.02] duration-300">
              <div className="absolute -top-3.5 bg-amber-500 text-white text-xs font-bold px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 z-10">
                <Trophy className="size-3.5" /> TOP SELLER
              </div>

              {/* Food Image with #1 Badge */}
              <div className="relative size-24 md:size-28 rounded-full mb-3.5 p-1 bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 shadow-lg shadow-amber-500/25 shrink-0 mt-1">
                {top1.imageUrl ? (
                  <img
                    src={top1.imageUrl}
                    alt={top1.name}
                    className="size-full rounded-full object-cover border-2 border-background"
                  />
                ) : (
                  <div className="size-full rounded-full bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 border-2 border-background">
                    <Utensils className="size-10 opacity-90" />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 size-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white font-black text-sm flex items-center justify-center shadow-lg border-2 border-background">
                  #1
                </div>
              </div>

              <h3 className="font-bold text-lg md:text-xl line-clamp-1 text-foreground">{top1.name}</h3>
              <p className="text-amber-600 dark:text-amber-400 font-bold text-lg mt-1 font-mono">{formatCurrency(top1.revenue)}</p>
              <p className="text-xs text-muted-foreground mt-1 font-medium">{top1.quantitySold} units sold</p>
            </div>
          )}

          {/* #3 Bronze Podium */}
          {top3 && (
            <div className="order-3 md:order-3 rounded-3xl border bg-card/60 backdrop-blur p-4 sm:p-6 flex flex-col items-center justify-center text-center mt-0 md:mt-10 relative overflow-hidden group shadow-sm hover:shadow-md transition-all">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-900/10 to-transparent opacity-50" />
              
              {/* Food Image with #3 Badge */}
              <div className="relative size-20 md:size-24 rounded-full mb-3.5 p-1 bg-gradient-to-br from-amber-700 via-amber-800 to-amber-950 shadow-md shrink-0">
                {top3.imageUrl ? (
                  <img
                    src={top3.imageUrl}
                    alt={top3.name}
                    className="size-full rounded-full object-cover border-2 border-background"
                  />
                ) : (
                  <div className="size-full rounded-full bg-amber-900/20 flex items-center justify-center text-amber-700 dark:text-amber-500 border-2 border-background">
                    <Utensils className="size-8 opacity-80" />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 size-7 rounded-full bg-amber-800 text-white font-black text-xs flex items-center justify-center shadow-md border-2 border-background">
                  #3
                </div>
              </div>

              <h3 className="font-semibold text-base line-clamp-1 text-foreground">{top3.name}</h3>
              <p className="text-sm font-semibold text-muted-foreground mt-1 font-mono">{formatCurrency(top3.revenue)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{top3.quantitySold} units sold</p>
            </div>
          )}
        </div>
      )}

      {/* Pillar Charts */}
      <div className="rounded-3xl border bg-card overflow-hidden">
        <div className="border-b px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-5 text-primary" />
            <h2 className="font-semibold">Performance Pillars (Top 10)</h2>
          </div>
          
          <div className="flex bg-muted p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("revenue")}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === "revenue" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              By Revenue
            </button>
            <button
              onClick={() => setActiveTab("volume")}
              className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${
                activeTab === "volume" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              By Volume
            </button>
          </div>
        </div>

        <div className="p-6 overflow-x-auto">
          <div className="min-w-[600px] h-[300px] flex items-end gap-2 pt-6">
            {top10.map((stat) => {
              const val = activeTab === "revenue" ? stat.revenue : stat.quantitySold;
              const heightPct = (val / maxValue) * 100;
              
              return (
                <div key={stat.id} className="flex-1 h-full flex flex-col items-center justify-end group relative">
                  
                  {/* Value displayed above pillar */}
                  <div className="text-[11px] font-bold text-foreground mb-1 whitespace-nowrap transition-all group-hover:-translate-y-1">
                    {activeTab === "revenue" ? formatCurrency(val) : val}
                  </div>
                  
                  {/* Pillar */}
                  <div 
                    className={`w-full relative rounded-t-lg transition-all duration-700 ease-out bg-gradient-to-t ${
                      activeTab === "revenue" ? "from-primary/20 to-primary" : "from-emerald-500/20 to-emerald-500"
                    }`}
                    style={{ 
                      height: `${Math.max(heightPct, 1)}%`
                    }}
                  />
                  
                  {/* Label with icon/thumbnail */}
                  <div className="h-12 w-full text-center mt-2 flex flex-col items-center">
                    <p className="text-[10px] font-medium text-muted-foreground line-clamp-2 leading-tight px-1" title={stat.name}>
                      {stat.name}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detailed Data Table */}
      <div className="rounded-3xl border bg-card overflow-hidden">
        <div className="border-b px-4 sm:px-6 py-4">
          <h2 className="font-semibold">Complete Product Analysis</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase font-semibold">
              <tr>
                <th className="px-4 sm:px-6 py-3 sm:py-4">Product</th>
                <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Orders Included In</th>
                <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Total Units Sold</th>
                <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedByRevenue.map((stat) => (
                <tr key={stat.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 sm:px-6 py-3 sm:py-4 font-medium flex items-center gap-2.5 sm:gap-3">
                    {stat.imageUrl ? (
                      <img
                        src={stat.imageUrl}
                        alt={stat.name}
                        className="size-8 sm:size-9 rounded-xl object-cover border shrink-0 shadow-sm"
                      />
                    ) : (
                      <div className="size-8 sm:size-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Package className="size-4" />
                      </div>
                    )}
                    <span className="truncate max-w-[140px] sm:max-w-[200px] md:max-w-none">{stat.name}</span>
                  </td>
                  <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted font-mono text-xs">
                      <Receipt className="size-3" /> {stat.orderCount}
                    </span>
                  </td>
                  <td className="px-4 sm:px-6 py-3 sm:py-4 text-right font-mono text-muted-foreground">
                    {stat.quantitySold}
                  </td>
                  <td className="px-4 sm:px-6 py-3 sm:py-4 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {formatCurrency(stat.revenue)}
                  </td>
                </tr>
              ))}
              {stats.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                    No sales data available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
