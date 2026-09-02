"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Settings,
  Tags,
  UtensilsCrossed,
  Percent,
  QrCode,
  ClipboardList,
  CreditCard,
  LogOut,
  Menu,
  X,
  LayoutGrid,
  TrendingUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";

interface SidebarProps {
  shopName: string;
  shopSlug: string;
  shopLogoUrl?: string | null;
}

interface NavSection {
  title: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Sales Analysis", icon: TrendingUp },
    ],
  },
  {
    title: "Store Catalog",
    items: [
      { href: "/admin/categories", label: "Categories", icon: Tags },
      { href: "/admin/products", label: "Products", icon: UtensilsCrossed },
      { href: "/admin/ai-menu", label: "AI Menu Generator", icon: Sparkles, badge: "AI" },
      { href: "/admin/taxes", label: "Taxes", icon: Percent },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ClipboardList },
      { href: "/admin/live-tables", label: "Live Tables", icon: LayoutGrid, badge: "Live" },
      { href: "/admin/qr", label: "QR Code", icon: QrCode },
    ],
  },
  {
    title: "Management",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/billing", label: "Billing", icon: CreditCard },
      { href: "/admin/tutorial", label: "Tutorial", icon: BookOpen },
    ],
  },
];

export function AdminSidebar({ shopName, shopSlug, shopLogoUrl }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [currentLogo, setCurrentLogo] = useState<string | null | undefined>(shopLogoUrl);
  const [currentName, setCurrentName] = useState<string>(shopName);
  const mobileNavRef = useRef<HTMLElement>(null);

  // Sync shop logo & name from props, local storage and live custom events
  useEffect(() => {
    setCurrentLogo(shopLogoUrl);
    setCurrentName(shopName);

    try {
      const cachedLogo = localStorage.getItem("dinova_shop_logo");
      const cachedName = localStorage.getItem("dinova_shop_name");
      if (cachedLogo) setCurrentLogo(cachedLogo);
      if (cachedName) setCurrentName(cachedName);
    } catch {}

    const handleShopUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ logoUrl?: string | null; businessName?: string }>;
      if (customEvent.detail) {
        if (customEvent.detail.logoUrl !== undefined) {
          setCurrentLogo(customEvent.detail.logoUrl);
        }
        if (customEvent.detail.businessName) {
          setCurrentName(customEvent.detail.businessName);
        }
      }
    };

    window.addEventListener("dinova-shop-updated", handleShopUpdate);
    return () => window.removeEventListener("dinova-shop-updated", handleShopUpdate);
  }, [shopLogoUrl, shopName]);

  // Sync collapsed state with root CSS variable for responsive layout adjustment
  useEffect(() => {
    const stored = localStorage.getItem("dinova_sidebar_collapsed");
    if (stored === "true") {
      setIsCollapsed(true);
      document.documentElement.style.setProperty("--sidebar-width", "80px");
    } else {
      document.documentElement.style.setProperty("--sidebar-width", "288px");
    }
  }, []);

  // Lock body scroll and ensure scroll position resets to top when mobile sidebar opens
  useEffect(() => {
    if (mobileOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      // Reset mobile navigation scroll to top immediately
      if (mobileNavRef.current) {
        mobileNavRef.current.scrollTop = 0;
      }

      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [mobileOpen]);

  const toggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    localStorage.setItem("dinova_sidebar_collapsed", String(nextState));
    document.documentElement.style.setProperty(
      "--sidebar-width",
      nextState ? "80px" : "288px"
    );
  };

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Logged out successfully");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to log out");
    }
  }

  const renderContent = (isMobile = false) => {
    const collapsed = isMobile ? false : isCollapsed;

    return (
      <div className="flex h-full flex-col select-none min-h-0 overflow-hidden">
        {/* Fixed Top Header & Branding */}
        <div className="shrink-0 space-y-3 pb-3">
          {/* Brand Row */}
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 py-1">
              <Logo className="size-10 rounded-2xl shadow-sm shrink-0" />
              {!isMobile && (
                <button
                  onClick={toggleCollapse}
                  className="flex size-7 items-center justify-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all duration-200 shadow-sm active:scale-95"
                  title="Expand Sidebar"
                  aria-label="Expand Sidebar"
                >
                  <ChevronRight className="size-4" />
                </button>
              )}
            </div>
          ) : (
            <div className={`flex items-center justify-between px-1 py-1 ${isMobile ? "pr-9" : ""}`}>
              <div className="flex items-center gap-3 min-w-0">
                <Logo className="size-10 rounded-2xl shadow-sm shrink-0 transition-transform duration-200 group-hover:scale-105" />
                <span className="text-xl font-black font-serif tracking-[0.16em] text-foreground drop-shadow-sm truncate">
                  DINOVA
                </span>
              </div>

              {/* Desktop Collapse Toggle */}
              {!isMobile && (
                <button
                  onClick={toggleCollapse}
                  className="hidden lg:flex size-7 items-center justify-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all duration-200 shadow-sm active:scale-95 shrink-0"
                  title="Collapse Sidebar"
                  aria-label="Collapse Sidebar"
                >
                  <ChevronLeft className="size-4" />
                </button>
              )}
            </div>
          )}

          {/* Shop Profile Card */}
          <div
            className={`relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-muted/30 to-primary/10 backdrop-blur-md shadow-sm transition-all duration-200 hover:border-primary/30 ${
              collapsed ? "flex items-center justify-center p-2" : "p-3"
            }`}
          >
            {collapsed ? (
              <div className="relative shrink-0 flex items-center justify-center" title={currentName}>
                {currentLogo ? (
                  <img
                    src={currentLogo}
                    alt={currentName}
                    className="size-9 rounded-xl object-cover bg-muted border border-border/60 shadow-sm"
                  />
                ) : (
                  <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-primary/90 to-purple-600 text-primary-foreground font-black text-sm shadow-sm">
                    {currentName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-background shadow-sm">
                  <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {currentLogo ? (
                    <img
                      src={currentLogo}
                      alt={currentName}
                      className="size-9 rounded-xl object-cover bg-muted border border-border/60 shadow-sm"
                    />
                  ) : (
                    <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-primary/90 to-purple-600 text-primary-foreground font-black text-sm shadow-sm">
                      {currentName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-background shadow-sm">
                    <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-sm truncate text-foreground leading-tight">
                    {currentName}
                  </h2>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Navigation Sections (Takes flex-1 remaining height cleanly) */}
        <nav
          ref={isMobile ? mobileNavRef : undefined}
          className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 scrollbar-none overscroll-contain"
        >
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              {/* Section Header */}
              {!collapsed ? (
                <div className="px-3 pt-1 pb-1">
                  <span className="text-[10px] font-black tracking-widest text-muted-foreground/60 uppercase">
                    {section.title}
                  </span>
                </div>
              ) : (
                <div className="my-2 border-t border-border/40" />
              )}

              {/* Section Nav Items */}
              <div className={`space-y-1.5 ${collapsed ? "flex flex-col items-center w-full" : ""}`}>
                {section.items.map((item) => {
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);

                  if (collapsed) {
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => isMobile && setMobileOpen(false)}
                        title={item.label}
                        className={`group relative flex items-center justify-center size-10 rounded-2xl transition-all duration-200 shrink-0 ${
                          isActive
                            ? "bg-gradient-to-r from-primary via-primary/95 to-primary/85 text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:scale-105"
                        }`}
                      >
                        <item.icon
                          className={`size-5 shrink-0 transition-transform duration-200 ${
                            isActive
                              ? "scale-110 text-primary-foreground"
                              : "text-muted-foreground group-hover:text-primary group-hover:scale-110"
                          }`}
                        />
                        {item.badge && (
                          <span className="absolute -top-1 -right-1 px-1 py-0.2 text-[8px] font-black rounded-full uppercase bg-amber-400 text-black shrink-0 shadow-xs border border-background">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  }

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm transition-all duration-200 min-h-[44px] ${
                        isActive
                          ? "bg-gradient-to-r from-primary via-primary/95 to-primary/85 text-primary-foreground font-semibold shadow-sm"
                          : "text-muted-foreground hover:bg-muted/80 hover:text-foreground hover:translate-x-1"
                      }`}
                    >
                      {/* Active glow accent bar */}
                      {isActive && (
                        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-5 w-1 rounded-full bg-primary-foreground/90 shadow-sm" />
                      )}

                      <item.icon
                        className={`size-4.5 shrink-0 transition-transform duration-200 ${
                          isActive
                            ? "scale-110 text-primary-foreground"
                            : "text-muted-foreground group-hover:text-primary group-hover:scale-110"
                        }`}
                      />

                      <span className="truncate flex-1 font-medium text-sm">{item.label}</span>

                      {item.badge && (
                        <span
                          className={`ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full transition-colors ${
                            isActive
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Fixed Bottom Actions & Logout */}
        <div className="shrink-0 pt-3 mt-auto border-t border-border/50">
          {collapsed ? (
            <button
              onClick={handleLogout}
              title="Log out"
              className="group flex items-center justify-center size-10 mx-auto rounded-2xl transition-all duration-200 text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:scale-105"
            >
              <LogOut className="size-5 shrink-0 group-hover:-translate-x-0.5 transition-transform duration-200" />
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="group flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 border border-transparent text-muted-foreground hover:border-destructive/20 hover:bg-destructive/10 hover:text-destructive min-h-[44px]"
            >
              <LogOut className="size-4.5 shrink-0 group-hover:-translate-x-0.5 transition-transform duration-200" />
              <span>Log out</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Hamburger Toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-2.5 left-2.5 z-50 inline-flex size-11 items-center justify-center rounded-2xl bg-background/90 backdrop-blur-xl border border-border/80 shadow-md lg:hidden hover:bg-muted text-foreground transition-all duration-200 active:scale-95"
        aria-label="Open navigation menu"
      >
        <Menu className="size-5" />
      </button>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-200" />
          <aside
            className="absolute left-2 top-2 bottom-2 w-[calc(100vw-3rem)] max-w-72 flex flex-col bg-background/95 border border-border/80 shadow-2xl rounded-3xl backdrop-blur-2xl p-3.5 animate-in slide-in-from-left duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border border-border/40 active:scale-95 z-20"
            >
              <X className="size-4" />
            </button>
            {renderContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Persistent Floating Glass Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-40 hidden h-screen p-2.5 flex-col lg:flex transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-72"
        }`}
      >
        <div
          className={`flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-card/75 backdrop-blur-2xl shadow-xl shadow-black/5 transition-all duration-300 ${
            isCollapsed ? "p-2" : "p-3.5"
          }`}
        >
          {renderContent(false)}
        </div>
      </aside>
    </>
  );
}
