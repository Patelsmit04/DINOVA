"use client";

import Link from "next/link";
import { Lock, ArrowRight, ShieldAlert } from "lucide-react";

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
    <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card p-8 shadow-sm text-center max-w-xl mx-auto my-12">
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 mb-4">
          <Lock className="size-7" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-3">
          <ShieldAlert className="size-3" />
          <span>Requires {requiredPlan} Plan</span>
        </div>

        <h2 className="text-2xl font-serif tracking-tight text-foreground">
          {title} is Locked
        </h2>

        <p className="text-sm text-muted-foreground mt-2 max-w-md leading-relaxed">
          {description}
        </p>

        {/* Upgrade Box & Actions */}
        <div className="mt-8 w-full p-4 rounded-2xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left text-xs">
            <p className="font-semibold text-foreground">Upgrade your plan to unlock full access</p>
          </div>

          <Link
            href="/admin/billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs shadow-xs active:scale-[0.98] transition-all shrink-0"
          >
            <span>Upgrade Plan Now</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
