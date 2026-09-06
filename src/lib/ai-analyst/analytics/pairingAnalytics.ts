// ─── PAIRING ANALYTICS — Product Co-occurrence & Combo Intelligence ────────
import type { ParsedOrder, ProductPairing, PairingMetrics } from "../types";
import { safeDiv } from "../constants";

export function calculatePairingMetrics(
  orders: ParsedOrder[],
  minCoOccurrence: number = 3
): PairingMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));
  const totalOrders = completed.length;

  if (totalOrders < 5) {
    return { pairings: [], topPairings: [], comboOpportunities: [] };
  }

  // Count individual product frequency and co-occurrence
  const productFrequency = new Map<string, { count: number; name: string; id: string }>();
  const pairCount = new Map<string, { count: number; productA: { id: string; name: string }; productB: { id: string; name: string }; combinedRevenue: number }>();

  for (const order of completed) {
    // Unique products in this order
    const uniqueProducts = new Map<string, { id: string; name: string; revenue: number }>();
    for (const item of order.items) {
      const key = item.productId || item.name;
      const existing = uniqueProducts.get(key);
      if (!existing) {
        uniqueProducts.set(key, { id: key, name: item.name, revenue: item.price * item.quantity });
      } else {
        existing.revenue += item.price * item.quantity;
      }
    }

    // Count individual frequencies
    for (const [key, prod] of uniqueProducts) {
      const freq = productFrequency.get(key) || { count: 0, name: prod.name, id: prod.id };
      freq.count += 1;
      productFrequency.set(key, freq);
    }

    // Count pairwise co-occurrences
    const productKeys = Array.from(uniqueProducts.keys()).sort();
    for (let i = 0; i < productKeys.length; i++) {
      for (let j = i + 1; j < productKeys.length; j++) {
        const pairKey = `${productKeys[i]}|${productKeys[j]}`;
        const pA = uniqueProducts.get(productKeys[i])!;
        const pB = uniqueProducts.get(productKeys[j])!;
        const existing = pairCount.get(pairKey);
        if (existing) {
          existing.count += 1;
          existing.combinedRevenue += pA.revenue + pB.revenue;
        } else {
          pairCount.set(pairKey, {
            count: 1,
            productA: { id: pA.id, name: pA.name },
            productB: { id: pB.id, name: pB.name },
            combinedRevenue: pA.revenue + pB.revenue,
          });
        }
      }
    }
  }

  // Build pairing metrics
  const pairings: ProductPairing[] = [];
  for (const [, pair] of pairCount) {
    if (pair.count < minCoOccurrence) continue;

    const freqA = productFrequency.get(pair.productA.id)?.count || 0;
    const freqB = productFrequency.get(pair.productB.id)?.count || 0;

    const support = safeDiv(pair.count, totalOrders);
    const confidence = safeDiv(pair.count, freqA); // P(B|A)
    const pBIndep = safeDiv(freqB, totalOrders);
    const lift = safeDiv(confidence, pBIndep, 1);

    pairings.push({
      productA: pair.productA,
      productB: pair.productB,
      coOccurrenceCount: pair.count,
      support,
      confidence,
      lift,
      potentialComboRevenue: safeDiv(pair.combinedRevenue, pair.count),
    });
  }

  // Sort by lift then by co-occurrence
  pairings.sort((a, b) => b.lift - a.lift || b.coOccurrenceCount - a.coOccurrenceCount);

  const topPairings = pairings.slice(0, 10);
  // Combo opportunities: high lift AND reasonable support
  const comboOpportunities = pairings
    .filter(p => p.lift > 1.2 && p.support > 0.05)
    .slice(0, 5);

  return { pairings, topPairings, comboOpportunities };
}
