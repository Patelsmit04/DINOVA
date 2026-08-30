"use client";

import Link from "next/link";
import { Lock, Sparkles, ArrowRight, ShieldAlert } from "lucide-react";

interface FeatureLockCardProps {
  title: string;
  description: string;
  requiredPlan?: "Pro" | "Enterprise" | "Pro or Enterprise";
}

export function FeatureLockCard({
  title,
  description,
  requiredPlan = "Pro or Enterprise",
}: FeatureLockCardProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-b from-card/90 via-card/75 to-primary/5 p-8 shadow-2xl backdrop-blur-2xl text-center max-w-xl mx-auto my-12">
      {/* Background Decorative Glows */}
      <div className="absolute -top-24 -left-24 size-48 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 size-48 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />

      {/* Lock Badge & Icon */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 via-primary/20 to-purple-500/20 border border-amber-500/30 text-amber-500 shadow-xl mb-4 animate-pulse">
          <Lock className="size-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-3">
          <Sparkles className="size-3" />
          <span>Requires {requiredPlan} Plan</span>
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
          {title} is Locked
        </h2>

        <p className="text-sm text-muted-foreground mt-2 max-w-md leading-relaxed">
          {description}
        </p>

        {/* Upgrade Box & Actions */}
        <div className="mt-8 w-full p-4 rounded-2xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left text-xs">
            <p className="font-bold text-foreground">Upgrade the plan to Unlock Full Access</p>
          </div>

          <Link
            href="/admin/billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary via-violet-600 to-indigo-600 text-white font-extrabold text-xs shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] transition-all shrink-0"
          >
            <span>Upgrade Plan Now</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
