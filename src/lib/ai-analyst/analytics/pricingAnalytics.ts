// ─── PRICING ANALYTICS — Pricing Simulation & Intelligence ─────────────────
import type { ParsedOrder, PricingScenario, PricingMetrics } from "../types";
import { safeDiv } from "../constants";

interface ProductPriceInfo {
  id: string;
  name: string;
  price: number;
}

export function calculatePricingScenarios(
  orders: ParsedOrder[],
  products: ProductPriceInfo[],
  customScenarios?: { productId: string; proposedPrice: number }[]
): PricingMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  // Current volume/revenue per product
  const productStats = new Map<string, { volume: number; revenue: number }>();
  for (const o of completed) {
    for (const item of o.items) {
      const key = item.productId || item.name;
      const existing = productStats.get(key) || { volume: 0, revenue: 0 };
      existing.volume += item.quantity;
      existing.revenue += item.price * item.quantity;
      productStats.set(key, existing);
    }
  }

  const scenarios: PricingScenario[] = [];

  // Default scenarios: +5%, +10%, -5% for top products
  const targetProducts = customScenarios
    ? customScenarios.map(cs => {
        const prod = products.find(p => p.id === cs.productId);
        return prod ? { product: prod, proposedPrice: cs.proposedPrice } : null;
      }).filter(Boolean) as { product: ProductPriceInfo; proposedPrice: number }[]
    : (() => {
        // Auto-select top 5 products by revenue
        const topProducts = products
          .filter(p => productStats.has(p.id))
          .sort((a, b) => (productStats.get(b.id)?.revenue || 0) - (productStats.get(a.id)?.revenue || 0))
          .slice(0, 5);

        const result: { product: ProductPriceInfo; proposedPrice: number }[] = [];
        for (const prod of topProducts) {
          result.push({ product: prod, proposedPrice: prod.price * 1.05 }); // +5%
          result.push({ product: prod, proposedPrice: prod.price * 1.10 }); // +10%
          result.push({ product: prod, proposedPrice: prod.price * 0.95 }); // -5%
        }
        return result;
      })();

  for (const { product, proposedPrice } of targetProducts) {
    const stats = productStats.get(product.id) || { volume: 0, revenue: 0 };
    const changePercent = safeDiv((proposedPrice - product.price), product.price) * 100;

    // Simple assumption: no volume change (since we don't have elasticity data)
    const estimatedNewRevenue = proposedPrice * stats.volume;

    scenarios.push({
      productId: product.id,
      productName: product.name,
      currentPrice: product.price,
      proposedPrice: Math.round(proposedPrice * 100) / 100,
      changePercent: Math.round(changePercent * 10) / 10,
      currentVolume: stats.volume,
      currentRevenue: stats.revenue,
      estimatedNewVolume: null, // No elasticity data
      estimatedNewRevenue,
      estimatedContribution: null, // No cost data
      elasticityAvailable: false,
      elasticityNote: "Insufficient historical evidence to estimate price elasticity reliably. Revenue estimate assumes constant volume.",
    });
  }

  return {
    scenarios,
    elasticityData: false,
  };
}
