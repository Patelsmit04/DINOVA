"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  ShieldAlert,
  CheckCircle2,
  Search,
  LogIn,
  IndianRupee,
  Users,
  Layers,
  Store,
  Eye,
  MapPin,
  Phone,
  MessageSquare,
  Mail,
  Receipt,
  X,
  Building2,
  ExternalLink,
  Key,
  EyeOff,
  Copy,
  Sparkles,
  Lock,
} from "lucide-react";
import { CustomSelect } from "@/components/custom-select";
import { ThemeToggle } from "@/components/theme-toggle";
import { toast } from "sonner";

interface ShopRow {
  id: string;
  businessName: string;
  slug: string;
  email: string;
  phone: string | null;
  whatsappNumber: string;
  businessType: string;
  address: string | null;
  gstNumber: string | null;
  upiId: string | null;
  logoUrl: string | null;
  acceptCash: boolean;
  numberOfTables: number;
  createdAt: string;
  isSuspended: boolean;
  totalRevenue: number;
  subscription: {
    plan: string;
    status: string;
    startDate?: string | null;
    endDate?: string | null;
  } | null;
  _count: {
    orders: number;
  };
}

interface OverviewResponse {
  totals: {
    shops: number;
    activeShops: number;
    inactiveShops: number;
    orders: number;
    totalRevenue: number;
    subscriptions: number;
    last30DaysSignups: number;
  };
  shops: ShopRow[];
}

export default function SuperAdminPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [updatingPlanId, setUpdatingPlanId] = useState<string | null>(null);
  const [impersonatingId, setImpersonatingId] = useState<string | null>(null);
  const [selectedShop, setSelectedShop] = useState<ShopRow | null>(null);

  // Password Management State
  const [passwordShop, setPasswordShop] = useState<ShopRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Passkey State
  const [unlocked, setUnlocked] = useState(false);
  const [passkey, setPasskey] = useState("");
  const [authenticating, setAuthenticating] = useState(false);

  function generateRandomPassword() {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$";
    let pass = "DINOVA#";
    for (let i = 0; i < 6; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(pass);
    setShowPassword(true);
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordShop) return;
    if (!newPassword.trim() || newPassword.trim().length < 4) {
      toast.error("Password must be at least 4 characters long");
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await fetch(`/api/superadmin/shops/${passwordShop.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword.trim() }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Failed to update password");
      }

      toast.success(`Password updated for ${passwordShop.businessName}!`);
      setPasswordShop(null);
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setUpdatingPassword(false);
    }
  }

  async function loadData() {
    try {
      const res = await fetch("/api/superadmin/overview");
      if (res.status === 401) {
        setUnlocked(false);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error();
      const payload = await res.json();
      setData(payload);
      setUnlocked(true);
    } catch {
      toast.error("Failed to load superadmin data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handlePasskeyUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!passkey.trim()) {
      toast.error("Please enter the secret key");
      return;
    }
    setAuthenticating(true);
    try {
      const res = await fetch(`/superadmin?key=${encodeURIComponent(passkey.trim())}`);
      if (res.ok) {
        toast.success("Access Granted");
        setUnlocked(true);
        loadData();
      } else {
        toast.error("Invalid Secret Key");
      }
    } catch {
      toast.error("Authentication failed");
    } finally {
      setAuthenticating(false);
    }
  }

  async function suspendShop(id: string, isSuspended: boolean) {
    try {
      const res = await fetch(`/api/superadmin/shops/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSuspended }),
      });
      if (!res.ok) throw new Error();
      toast.success(isSuspended ? "Shop suspended" : "Shop activated");
      if (selectedShop?.id === id) {
        setSelectedShop((prev) => prev ? { ...prev, isSuspended } : null);
      }
      loadData();
    } catch {
      toast.error("Action failed");
    }
  }

  async function handlePlanChange(shopId: string, newPlan: string) {
    setUpdatingPlanId(shopId);
    try {
      const res = await fetch(`/api/superadmin/shops/${shopId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: newPlan }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Plan updated to ${newPlan}`);
      if (selectedShop?.id === shopId) {
        setSelectedShop((prev) =>
          prev
            ? {
                ...prev,
                subscription: prev.subscription
                  ? { ...prev.subscription, plan: newPlan }
                  : { plan: newPlan, status: "ACTIVE" },
              }
            : null
        );
      }
      loadData();
    } catch {
      toast.error("Failed to update plan");
    } finally {
      setUpdatingPlanId(null);
    }
  }

  async function handleImpersonate(shopId: string) {
    setImpersonatingId(shopId);
    try {
      const res = await fetch(`/api/superadmin/shops/${shopId}/impersonate`, {
        method: "POST",
      });
      if (!res.ok) throw new Error();
      toast.success("Logging in as restaurant...");
      window.location.href = "/admin";
    } catch {
      toast.error("Could not impersonate shop");
    } finally {
      setImpersonatingId(null);
    }
  }

  const filteredShops = useMemo(() => {
    if (!data?.shops) return [];
    return data.shops.filter((shop) => {
      const matchesSearch =
        shop.businessName.toLowerCase().includes(search.toLowerCase()) ||
        shop.email.toLowerCase().includes(search.toLowerCase()) ||
        shop.slug.toLowerCase().includes(search.toLowerCase());

      const plan = shop.subscription?.plan || "FREE";
      const matchesPlan = filterPlan === "all" || plan === filterPlan;

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && !shop.isSuspended) ||
        (filterStatus === "suspended" && shop.isSuspended);

      return matchesSearch && matchesPlan && matchesStatus;
    });
  }, [data, search, filterPlan, filterStatus]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Loading Superadmin Command Center...</p>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 text-foreground">
        <div className="max-w-md w-full rounded-3xl border border-border/60 bg-card p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* DINOVA official logo in square frame with circular corners */}
              <div className="size-12 rounded-2xl border border-border/60 bg-card p-1.5 shadow-md flex items-center justify-center overflow-hidden shrink-0">
                <img src="/logo.png" alt="DINOVA" className="size-full object-contain rounded-xl" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">DINOVA Superadmin</h1>
                <p className="text-xs text-muted-foreground">Enter developer key to unlock panel</p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <form onSubmit={handlePasskeyUnlock} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Secret Access Key</label>
              <input
                type="password"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter secret key (e.g. supersecret)"
                className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border/60 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={authenticating}
              className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {authenticating ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
              <span>Unlock Command Center</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8 space-y-8 font-sans">
      {/* Header with DINOVA Logo & Theme Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div className="flex items-center gap-4">
          {/* DINOVA official logo in square frame with circular corners */}
          <div className="size-14 rounded-2xl border border-border/60 bg-card p-1.5 shadow-md flex items-center justify-center overflow-hidden shrink-0">
            <img src="/logo.png" alt="DINOVA" className="size-full object-contain rounded-xl" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">
                DINOVA Superadmin
              </h1>
              <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-bold text-primary tracking-wide">
                v1.0 LIVE
              </span>
            </div>
            <p className="text-muted-foreground text-xs mt-0.5">
              Global developer command center & restaurant management panel.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="hidden sm:flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-muted-foreground font-mono font-semibold">SECURE DEV CONSOLE</span>
          </div>
        </div>
      </div>

      {/* Metrics Section */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Restaurants"
          value={data.totals.shops}
          icon={Store}
          subtitle={`${data.totals.last30DaysSignups} signups last 30d`}
        />
        <MetricCard
          label="Active Services"
          value={data.totals.activeShops}
          icon={Users}
          subtitle={`${data.totals.inactiveShops} suspended / inactive`}
        />
        <MetricCard
          label="Global Orders"
          value={data.totals.orders}
          icon={Layers}
          subtitle="Processed in system"
        />
        <MetricCard
          label="Platform Revenue"
          value={`₹${data.totals.totalRevenue.toLocaleString("en-IN")}`}
          icon={IndianRupee}
          subtitle="Calculated subscription sales"
        />
      </section>

      {/* Controls & Search */}
      <div className="relative z-30 flex flex-col gap-3 md:flex-row md:items-center md:justify-between bg-card border border-border/60 p-4 rounded-2xl shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by restaurant name, email, slug..."
            className="h-10 w-full rounded-xl border border-border/60 bg-muted/40 pl-10 pr-4 py-2 text-xs outline-none placeholder:text-muted-foreground focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all text-foreground font-medium"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <CustomSelect
            value={filterPlan}
            onChange={(value) => setFilterPlan(value)}
            options={[
              { value: "all", label: "All Plans" },
              { value: "FREE", label: "Free" },
              { value: "STARTER", label: "Starter" },
              { value: "PRO", label: "Pro" },
              { value: "ENTERPRISE", label: "Enterprise" },
            ]}
          />
          <CustomSelect
            value={filterStatus}
            onChange={(value) => setFilterStatus(value)}
            options={[
              { value: "all", label: "All Status" },
              { value: "active", label: "Active Only" },
              { value: "suspended", label: "Suspended Only" },
            ]}
          />
        </div>
      </div>

      {/* Registered Restaurants Table */}
      <section className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-sm">
        <div className="px-6 py-5 border-b border-border/60 bg-muted/20 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg text-foreground">Registered Restaurants</h2>
            <p className="text-muted-foreground text-xs mt-0.5">
              Click any restaurant row to view detailed contact, address & subscription breakdown.
            </p>
          </div>
          <span className="text-xs text-muted-foreground font-semibold font-mono">
            {filteredShops.length} {filteredShops.length === 1 ? "Shop" : "Shops"}
          </span>
        </div>

        {filteredShops.length === 0 ? (
          <div className="py-20 text-center space-y-2 text-muted-foreground">
            <Store className="size-10 mx-auto text-muted-foreground/60" />
            <p className="font-semibold text-foreground">No restaurants match your search</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse text-left">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-bold uppercase tracking-wider bg-muted/40">
                  <th className="px-6 py-4">Restaurant</th>
                  <th className="px-6 py-4">Subscription Plan</th>
                  <th className="px-6 py-4 text-center">Orders</th>
                  <th className="px-6 py-4 text-right">Shop Revenue</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredShops.map((shop) => {
                  const plan = shop.subscription?.plan || "FREE";
                  const isSuspended = shop.isSuspended;

                  return (
                    <tr
                      key={shop.id}
                      className="hover:bg-muted/30 transition-colors align-middle cursor-pointer group"
                      onClick={() => setSelectedShop(shop)}
                    >
                      {/* Name & Slug */}
                      <td className="px-6 py-4.5">
                        <div className="flex items-center gap-3">
                          {shop.logoUrl ? (
                            <img
                              src={shop.logoUrl}
                              alt={shop.businessName}
                              className="size-9 rounded-xl object-cover border border-border/60 shrink-0"
                            />
                          ) : (
                            <div className="size-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs shrink-0">
                              {shop.businessName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                              <span>{shop.businessName}</span>
                              <Eye className="size-3.5 opacity-0 group-hover:opacity-100 text-muted-foreground transition-opacity" />
                            </div>
                            <div className="text-muted-foreground text-[11px] mt-0.5">{shop.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Subscription Plan selector */}
                      <td className="px-6 py-4.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <CustomSelect
                            value={plan}
                            onChange={(value) => handlePlanChange(shop.id, value)}
                            disabled={updatingPlanId === shop.id}
                            options={[
                              { value: "FREE", label: "Free" },
                              { value: "STARTER", label: "Starter" },
                              { value: "PRO", label: "Pro" },
                              { value: "ENTERPRISE", label: "Enterprise" },
                            ]}
                          />
                          {updatingPlanId === shop.id && (
                            <Loader2 className="size-3.5 animate-spin text-primary" />
                          )}
                        </div>
                      </td>

                      {/* Orders Count */}
                      <td className="px-6 py-4.5 text-center font-mono font-medium text-foreground">
                        {shop._count.orders}
                      </td>

                      {/* Sales Revenue */}
                      <td className="px-6 py-4.5 text-right font-mono font-bold text-foreground">
                        ₹{shop.totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* Status badge */}
                      <td className="px-6 py-4.5 text-center">
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 text-[11px] text-red-600 dark:text-red-400 font-semibold">
                            <ShieldAlert className="size-3" /> Suspended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="size-3" /> Active
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedShop(shop)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-muted hover:bg-muted/80 text-[11px] font-semibold px-2.5 text-foreground border border-border/60 transition-colors"
                          >
                            <Eye className="size-3" /> Details
                          </button>
                          <button
                            onClick={() => {
                              setPasswordShop(shop);
                              setNewPassword("");
                              setShowPassword(false);
                            }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[11px] font-bold px-2.5 border border-amber-500/20 transition-colors"
                            title="Change Restaurant Password"
                          >
                            <Key className="size-3" /> Password
                          </button>
                          <button
                            onClick={() => handleImpersonate(shop.id)}
                            disabled={impersonatingId === shop.id}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold px-2.5 border border-primary/20 transition-colors disabled:opacity-50"
                          >
                            {impersonatingId === shop.id ? (
                              <Loader2 className="size-3 animate-spin text-primary" />
                            ) : (
                              <LogIn className="size-3" />
                            )}
                            Login As
                          </button>
                          {isSuspended ? (
                            <button
                              onClick={() => suspendShop(shop.id, false)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 px-2.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 transition-colors"
                            >
                              Activate
                            </button>
                          ) : (
                            <button
                              onClick={() => suspendShop(shop.id, true)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400 transition-colors"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* In-depth Shop Details Modal */}
      {selectedShop && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border text-card-foreground rounded-3xl p-6 max-w-xl w-full space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div className="flex items-center gap-3">
                {selectedShop.logoUrl ? (
                  <img
                    src={selectedShop.logoUrl}
                    alt={selectedShop.businessName}
                    className="size-12 rounded-2xl object-cover border border-border/60 shadow-md"
                  />
                ) : (
                  <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-base shadow-md">
                    {selectedShop.businessName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                    {selectedShop.businessName}
                    <a
                      href={`/order/${selectedShop.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline text-xs"
                    >
                      <ExternalLink className="size-3.5 inline" />
                    </a>
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">/order/{selectedShop.slug}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedShop(null)}
                className="size-8 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Details Grid */}
            <div className="space-y-4 text-xs">
              {/* Contact Information */}
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2.5">
                <div className="font-bold text-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                  <Mail className="size-3.5 text-primary" /> Contact Details
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Owner Email</span>
                    <span className="font-medium text-foreground select-all">{selectedShop.email}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">WhatsApp Number</span>
                    <a
                      href={`https://wa.me/${selectedShop.whatsappNumber.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <MessageSquare className="size-3" />
                      {selectedShop.whatsappNumber}
                    </a>
                  </div>
                  {selectedShop.phone && (
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Phone Number</span>
                      <span className="font-medium text-foreground flex items-center gap-1">
                        <Phone className="size-3 text-muted-foreground" />
                        {selectedShop.phone}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Account Security & Password */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/5 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Key className="size-3.5" /> Account Security & Password
                  </div>
                  <button
                    onClick={() => {
                      setPasswordShop(selectedShop);
                      setNewPassword("");
                      setShowPassword(false);
                    }}
                    className="h-8 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold px-3 text-xs shadow-sm hover:bg-amber-400 transition-colors"
                  >
                    <Key className="size-3.5" />
                    <span>Change Password</span>
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Superadmin can change or auto-generate a new login password for {selectedShop.businessName} at any time.
                </p>
              </div>

              {/* Business & Address */}
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2.5">
                <div className="font-bold text-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                  <Building2 className="size-3.5 text-primary" /> Business & Operations
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Business Type</span>
                    <span className="font-semibold text-foreground">{selectedShop.businessType}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Tables Configured</span>
                    <span className="font-semibold text-foreground">{selectedShop.numberOfTables} Tables</span>
                  </div>
                  {selectedShop.address && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Full Address</span>
                      <span className="font-medium text-foreground flex items-start gap-1">
                        <MapPin className="size-3 text-muted-foreground shrink-0 mt-0.5" />
                        {selectedShop.address}
                      </span>
                    </div>
                  )}
                  {selectedShop.gstNumber && (
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">GST Number</span>
                      <span className="font-mono text-foreground">{selectedShop.gstNumber}</span>
                    </div>
                  )}
                  {selectedShop.upiId && (
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-semibold">UPI Payment ID</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">{selectedShop.upiId}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Metrics & Performance */}
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2.5">
                <div className="font-bold text-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                  <Receipt className="size-3.5 text-primary" /> Sales Performance & Metrics
                </div>
                <div className="grid grid-cols-3 gap-3 pt-1 text-center">
                  <div className="p-2.5 rounded-xl bg-card border border-border/60 shadow-sm">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Total Revenue</span>
                    <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                      ₹{selectedShop.totalRevenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-card border border-border/60 shadow-sm">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Orders Placed</span>
                    <span className="font-bold font-mono text-foreground text-sm">
                      {selectedShop._count.orders}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-card border border-border/60 shadow-sm">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Joined Date</span>
                    <span className="font-medium text-foreground text-[11px] block mt-0.5">
                      {new Date(selectedShop.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex gap-2 pt-2 border-t border-border/60">
              <button
                onClick={() => handleImpersonate(selectedShop.id)}
                disabled={impersonatingId === selectedShop.id}
                className="flex-1 h-11 rounded-2xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-md"
              >
                {impersonatingId === selectedShop.id ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                <span>Login As Restaurant</span>
              </button>

              {selectedShop.isSuspended ? (
                <button
                  onClick={() => suspendShop(selectedShop.id, false)}
                  className="px-4 h-11 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold text-xs transition-colors"
                >
                  Activate Account
                </button>
              ) : (
                <button
                  onClick={() => suspendShop(selectedShop.id, true)}
                  className="px-4 h-11 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 font-semibold text-xs transition-colors"
                >
                  Suspend Account
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordShop && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-card border border-border text-card-foreground rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Key className="size-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">Change Password</h3>
                  <p className="text-xs text-muted-foreground">{passwordShop.businessName}</p>
                </div>
              </div>
              <button
                onClick={() => setPasswordShop(null)}
                className="size-8 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground flex items-center justify-center transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Account Email</span>
                <p className="text-sm font-mono font-medium text-foreground bg-muted/40 p-2.5 rounded-xl border border-border/50">
                  {passwordShop.email}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground uppercase tracking-wider">New Password</label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="size-3" /> Auto-Generate
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 4 chars)"
                    required
                    minLength={4}
                    className="w-full h-11 px-4 pr-20 rounded-2xl border border-border/60 bg-muted/30 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {newPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(newPassword);
                          toast.success("Password copied to clipboard!");
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        title="Copy password"
                      >
                        <Copy className="size-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordShop(null)}
                  disabled={updatingPassword}
                  className="flex-1 h-11 rounded-2xl border border-border text-xs font-semibold hover:bg-muted transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPassword || !newPassword.trim()}
                  className="flex-1 h-11 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingPassword ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Key className="size-4" />
                      <span>Save New Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  subtitle,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  subtitle: string;
}) {
  return (
    <div className="rounded-3xl border border-border/60 bg-card p-6 space-y-3 shadow-sm text-card-foreground">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
          <Icon className="size-5" />
        </div>
      </div>
      <div>
        <div className="text-2xl md:text-3xl font-black text-foreground font-mono tracking-tight">{value}</div>
        <p className="text-xs text-muted-foreground mt-1 font-medium">{subtitle}</p>
      </div>
    </div>
  );
}
