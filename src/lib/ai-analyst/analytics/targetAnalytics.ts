// ─── TARGET ANALYTICS — Growth Target Progress Calculations ────────────────
import type { TargetMetric, TargetMetrics, TargetType, ParsedOrder } from "../types";
import { safeDiv } from "../constants";

interface GrowthTargetRecord {
  id: string;
  targetType: string;
  targetValue: number;
  periodStart: Date;
  periodEnd: Date;
  status: string;
}

export function calculateTargetMetrics(
  targets: GrowthTargetRecord[],
  orders: ParsedOrder[]
): TargetMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const now = new Date();

  const activeTargets = targets.filter(t => t.status === "ACTIVE");
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  const metrics: TargetMetric[] = activeTargets.map(target => {
    // Filter orders within target period
    const periodOrders = completed.filter(
      o => o.createdAt >= target.periodStart && o.createdAt <= target.periodEnd
    );

    // Calculate actual based on target type
    let currentActual: number;
    switch (target.targetType as TargetType) {
      case "REVENUE":
        currentActual = periodOrders.reduce((s, o) => s + o.grandTotal, 0);
        break;
      case "ORDERS":
        currentActual = periodOrders.length;
        break;
      case "AOV":
        currentActual = periodOrders.length > 0
          ? safeDiv(periodOrders.reduce((s, o) => s + o.grandTotal, 0), periodOrders.length)
          : 0;
        break;
      default:
        currentActual = periodOrders.reduce((s, o) => s + o.grandTotal, 0);
    }

    const totalDays = Math.max(1, Math.ceil(
      (target.periodEnd.getTime() - target.periodStart.getTime()) / 86400000
    ));
    const daysElapsed = Math.max(0, Math.ceil(
      (Math.min(now.getTime(), target.periodEnd.getTime()) - target.periodStart.getTime()) / 86400000
    ));
    const daysRemaining = Math.max(0, totalDays - daysElapsed);

    const remainingGap = Math.max(0, target.targetValue - currentActual);
    const requiredDailyPace = daysRemaining > 0 ? safeDiv(remainingGap, daysRemaining) : 0;
    const currentDailyPace = daysElapsed > 0 ? safeDiv(currentActual, daysElapsed) : 0;
    const projectedFinalResult = currentDailyPace * totalDays;
    const achievementPercent = safeDiv(currentActual, target.targetValue) * 100;
    const onTrack = projectedFinalResult >= target.targetValue;
    const requiredImprovement = currentDailyPace > 0
      ? ((requiredDailyPace - currentDailyPace) / currentDailyPace) * 100
      : 100;

    return {
      targetId: target.id,
      targetType: target.targetType as TargetType,
      targetValue: target.targetValue,
      currentActual,
      remainingGap,
      daysRemaining,
      daysElapsed,
      requiredDailyPace,
      currentDailyPace,
      projectedFinalResult,
      onTrack,
      achievementPercent,
      requiredImprovement,
    };
  });

  return {
    targets: metrics,
    activeTargets: metrics.length,
  };
}
