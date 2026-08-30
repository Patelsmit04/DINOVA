import { redirect } from "next/navigation";
import { getSession, clearSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminSidebar } from "@/components/admin/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationsBell } from "@/components/admin/notifications";

import { Logo } from "@/components/logo";

import Link from "next/link";
import { Sparkles, AlertTriangle } from "lucide-react";
import { getShopSubscriptionInfo } from "@/lib/subscription-server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const [shop, subInfo] = await Promise.all([
    prisma.shop.findUnique({
      where: { id: session.shopId },
      select: { businessName: true, slug: true, logoUrl: true },
    }),
    getShopSubscriptionInfo(session.shopId),
  ]);

  if (!shop) {
    await clearSession();
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <AdminSidebar shopName={shop.businessName} shopSlug={shop.slug} shopLogoUrl={shop.logoUrl} />

      {/* Main content area */}
      <div className="transition-all duration-300 ease-in-out lg:pl-[var(--sidebar-width,288px)]">
        {/* Trial Status Banner */}
        {subInfo.isTrial && (
          <div className="bg-gradient-to-r from-violet-600 via-primary to-indigo-600 text-white text-xs font-medium px-3 sm:px-4 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 sm:gap-0 shadow-sm border-b border-primary/20">
            <div className="flex items-center gap-2">
              <Sparkles className="size-3.5 shrink-0 animate-pulse text-amber-300" />
              <span>
                <strong>14-Day Free Trial:</strong> {subInfo.trialDaysLeft} day{subInfo.trialDaysLeft !== 1 ? "s" : ""} remaining.
              </span>
            </div>
            <Link href="/admin/billing" className="inline-flex items-center gap-1 font-bold underline hover:opacity-90 transition-opacity">
              Upgrade Plan →
            </Link>
          </div>
        )}

        {subInfo.isExpired && (
          <div className="bg-destructive text-destructive-foreground text-xs font-medium px-3 sm:px-4 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 sm:gap-0 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-3.5 shrink-0 animate-bounce" />
              <span>
                <strong>Trial Expired:</strong> Upgrade to Starter, Pro, or Enterprise to continue unlimited access.
              </span>
            </div>
            <Link href="/admin/billing" className="inline-flex items-center gap-1 font-bold underline hover:opacity-90 transition-opacity">
              Upgrade Now →
            </Link>
          </div>
        )}
        {/* Top header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 backdrop-blur-md px-4 pl-14 lg:px-6">
          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            {shop.logoUrl ? (
              <img
                src={shop.logoUrl}
                alt={shop.businessName}
                className="size-8 rounded-lg object-cover bg-muted border border-border/50 shadow-sm shrink-0"
              />
            ) : (
              <Logo className="size-8 shrink-0" />
            )}
            <span className="text-sm font-bold text-foreground truncate max-w-[120px] sm:max-w-[160px] md:max-w-xs">
              {shop.businessName}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <NotificationsBell />
            <ThemeToggle />
          </div>
        </header>

        {/* Page content */}
        <main className="px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}
