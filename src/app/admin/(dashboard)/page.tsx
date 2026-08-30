import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Settings, Tags, UtensilsCrossed, QrCode, Store, TrendingUp, ShoppingBag, Check } from "lucide-react";
import AnalyticsCharts from "@/components/admin/analytics-charts";

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session) redirect("/login");

  const shop = await prisma.shop.findUnique({
    where: { id: session.shopId },
    include: {
      _count: {
        select: { categories: true, products: true },
      },
    },
  });

  if (!shop) redirect("/login");

  // Fetch shop orders for graphs
  const orders = await prisma.order.findMany({
    where: { shopId: shop.id, status: { not: "CANCELLED" } },
    select: { createdAt: true, grandTotal: true },
  });

  const ordersData = orders.map(o => ({
    createdAt: o.createdAt.toISOString(),
    grandTotal: o.grandTotal,
  }));

  const totalRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);

  const rawChecklist = [
    {
      label: "Add your logo & business info",
      href: "/admin/settings",
      icon: Settings,
      isCompleted: !!shop.logoUrl,
    },
    {
      label: "Add a category",
      href: "/admin/categories",
      icon: Tags,
      isCompleted: shop._count.categories > 0,
    },
    {
      label: "Add your first product",
      href: "/admin/products",
      icon: UtensilsCrossed,
      isCompleted: shop._count.products > 0,
    },
    {
      label: "Set your WhatsApp number",
      href: "/admin/settings",
      icon: Settings,
      isCompleted: !!shop.whatsappNumber,
    },
  ];

  const completedCount = rawChecklist.filter(item => item.isCompleted).length;
  const totalCount = rawChecklist.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="w-full space-y-8">
      {/* Welcome & Stats Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card/60 backdrop-blur-md border border-border/50 rounded-3xl p-4 sm:p-6 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Welcome back, {shop.businessName}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Here is your live restaurant progress and performance overview.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">LIVE AUTOMATION OS</span>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Sales</span>
            <p className="text-xl sm:text-2xl font-bold font-mono text-foreground">₹{totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <TrendingUp className="size-6" />
          </div>
        </div>

        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Total Orders</span>
            <p className="text-2xl font-bold font-mono text-foreground">{orders.length}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
            <ShoppingBag className="size-6" />
          </div>
        </div>

        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Order Method</span>
            <p className="text-base font-bold uppercase text-foreground mt-1">{shop.orderDeliveryMethod}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400">
            <Store className="size-6" />
          </div>
        </div>
      </div>

      {/* Performance Analytics Charts */}
      <AnalyticsCharts orders={ordersData} />

      {/* Setup Checklist & Ready to Go Live Grid (Matching User Attached Image) */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Setup checklist Card */}
        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 flex flex-col justify-between space-y-5 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="font-bold text-lg text-foreground">Setup checklist</h2>
                <p className="text-xs text-muted-foreground">Complete these to go fully live.</p>
              </div>
              <span className="text-xs font-bold text-muted-foreground bg-muted px-3 py-1 rounded-full border border-border/40">
                {completedCount}/{totalCount}
              </span>
            </div>

            {/* Progress bar across top */}
            <div className="h-2 w-full bg-muted/80 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-in-out" 
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* 4 Checklist Items */}
            <div className="space-y-2.5 pt-1">
              {rawChecklist.map((item, i) => (
                <Link
                  key={i}
                  href={item.href}
                  className={`flex items-center gap-3.5 rounded-2xl border border-border/60 p-3.5 text-sm transition-all duration-200 group hover:border-emerald-500/40 hover:bg-muted/30 ${
                    item.isCompleted ? "bg-muted/10 opacity-90" : "bg-card"
                  }`}
                >
                  <div className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    item.isCompleted 
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" 
                      : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                  }`}>
                    {item.isCompleted ? (
                      <Check className="size-4 stroke-[3]" />
                    ) : (
                      <item.icon className="size-4" />
                    )}
                  </div>
                  <span className={`font-semibold ${item.isCompleted ? "text-muted-foreground line-through" : "text-foreground"}`}>
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Ready to Go Live Card */}
        <div className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 flex flex-col justify-between space-y-6 shadow-sm">
          <div className="space-y-3">
            <h2 className="font-bold text-lg text-foreground">Ready to Go Live</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Download your auto-generated table QR codes, print them, and place them on your tables. Customers can scan them to order instantly.
            </p>
          </div>

          <div className="pt-4">
            <Link
              href="/admin/qr"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
            >
              <QrCode className="size-5" />
              Get Table QR Codes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
