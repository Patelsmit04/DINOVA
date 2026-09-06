import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getShopSubscriptionInfo } from "@/lib/subscription-server";
import { FeatureLockCard } from "@/components/admin/feature-lock-card";
import { AIAnalystDashboard } from "@/components/admin/ai-analyst/ai-analyst-dashboard";

export default async function AIAnalystPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const subInfo = await getShopSubscriptionInfo(session.shopId);
  const isUnlocked = subInfo.plan === "Pro" || subInfo.plan === "Enterprise";

  if (!isUnlocked) {
    return (
      <div className="w-full py-6">
        <FeatureLockCard
          title="DINOVA AI Analyst"
          description="AI-powered restaurant intelligence, growth strategies, and actionable insights are available on Pro and Enterprise plans."
          requiredPlan="Pro or Enterprise"
        />
      </div>
    );
  }

  return (
    <div className="w-full">
      <AIAnalystDashboard plan={subInfo.plan} />
    </div>
  );
}
