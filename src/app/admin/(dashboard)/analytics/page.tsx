import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProductAnalyticsClient, ProductStat } from "@/components/admin/product-analytics-client";
import { getShopSubscriptionInfo } from "@/lib/subscription-server";
import { FeatureLockCard } from "@/components/admin/feature-lock-card";

export default async function AnalyticsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const subInfo = await getShopSubscriptionInfo(session.shopId);

  const isUnlocked = subInfo.plan === "Pro" || subInfo.plan === "Enterprise";

  // Lock Sales & Revenue Analytics for Starter, Free Trial, and Expired accounts
  if (!isUnlocked) {
    return (
      <div className="w-full py-6">
        <FeatureLockCard
          title="Sales & Product Analytics"
          description="Detailed product sales analytics, revenue breakdowns, and order volume insights are reserved for Pro and Enterprise plans."
          requiredPlan="Pro or Enterprise"
        />
      </div>
    );
  }

  // Fetch all successful/completed/served/pending/accepted/preparing/ready orders
  // and all shop products to attach images
  const [orders, products] = await Promise.all([
    prisma.order.findMany({
      where: {
        shopId: session.shopId,
        status: { not: "CANCELLED" },
      },
      select: {
        items: true,
      },
    }),
    prisma.product.findMany({
      where: { shopId: session.shopId },
      select: {
        id: true,
        name: true,
        imageUrl: true,
      },
    }),
  ]);

  const productMap = new Map<string, { id: string; name: string; imageUrl: string | null }>();
  products.forEach((p) => {
    productMap.set(p.id, p);
    productMap.set(p.name.toLowerCase().trim(), p);
  });

  const productStatsMap = new Map<string, ProductStat>();

  orders.forEach((order) => {
    try {
      const items = JSON.parse(order.items) as { id?: string; name: string; price: number; quantity: number }[];
      
      // Some items might share the same name if they don't have an ID, use name as fallback key
      items.forEach((item) => {
        const key = item.id || item.name;
        const matched = item.id ? productMap.get(item.id) : productMap.get(item.name.toLowerCase().trim());
        
        const existing = productStatsMap.get(key) || {
          id: key,
          name: item.name,
          revenue: 0,
          orderCount: 0,
          quantitySold: 0,
          imageUrl: matched?.imageUrl || null,
        };

        if (!existing.imageUrl && matched?.imageUrl) {
          existing.imageUrl = matched.imageUrl;
        }

        existing.revenue += item.price * item.quantity;
        existing.quantitySold += item.quantity;
        existing.orderCount += 1;

        productStatsMap.set(key, existing);
      });
    } catch (e) {
      // Ignore parse errors for old/corrupt order records
      console.error("Failed to parse order items in analytics", e);
    }
  });

  const statsArray = Array.from(productStatsMap.values());

  return (
    <div className="w-full">
      <ProductAnalyticsClient stats={statsArray} />
    </div>
  );
}
