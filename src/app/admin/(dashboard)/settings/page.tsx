"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Loader2, Store, Phone, CreditCard, Sliders, ShieldCheck, Cpu } from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { CustomSelect } from "@/components/custom-select";
import { DataBackupSection } from "@/components/admin/data-backup-section";

interface ShopSettings {
  businessName: string;
  businessType: string;
  logoUrl: string | null;
  phone: string | null;
  whatsappNumber: string;
  gstNumber: string | null;
  currency: string;
  address: string | null;
  upiId: string | null;
  bankName: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
  paymentQrImageUrl: string | null;
  acceptCash: boolean;
  requireCustomerName: boolean;
  requirePhone: boolean;
  requireTableNumber: boolean;
  requireDeliveryAddress: boolean;
  allowNotes: boolean;
  saveOrdersToDb: boolean;
  orderDeliveryMethod: "WHATSAPP" | "DIRECT" | "BOTH";
  numberOfTables: number;
  menuIsLive: boolean;
  subscription?: {
    plan: string;
    status: string;
    endDate: string | null;
    graceEndsAt: string | null;
    autoRenew: boolean;
  };
}

const BUSINESS_TYPES = [
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "CAFE_TEA_STALL", label: "Cafe / Tea Stall" },
  { value: "BAKERY", label: "Bakery" },
  { value: "CLOUD_KITCHEN", label: "Cloud Kitchen" },
  { value: "FOOD_TRUCK", label: "Food Truck" },
  { value: "DHABA", label: "Dhaba" },
];

const DELIVERY_METHODS = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "DIRECT", label: "Direct to Device" },
  { value: "BOTH", label: "Both (WhatsApp + Dashboard)" },
] as const;

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 px-1 cursor-pointer group hover:bg-muted/30 rounded-xl transition-colors">
      <div>
        <div className="text-sm font-semibold text-foreground">{label}</div>
        {description && (
          <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
        )}
      </div>
      <button
        type="button"
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ease-in-out ${
          checked ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ease-in-out ${
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          } mt-[2px]`}
        />
      </button>
    </label>
  );
}

function InputField({
  label,
  required,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      <input
        {...props}
        className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
      />
    </div>
  );
}

function ChangePasswordSection() {
  const [step, setStep] = useState<"request" | "verify">("request");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-password-change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to request change");
        return;
      }
      toast.success("OTP sent to your email!");
      setStep("verify");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to change password");
        return;
      }
      toast.success("Password changed successfully!");
      setStep("request");
      setCurrentPassword("");
      setNewPassword("");
      setOtp("");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border border-border/60 bg-card p-6 space-y-4 shadow-sm">
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-primary/10 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <h2 className="font-bold text-base text-foreground">Security</h2>
      </div>
      
      {step === "request" ? (
        <form onSubmit={handleRequest} className="space-y-4 max-w-md">
          <InputField
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          <InputField
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            required
            minLength={6}
          />
          <button
            type="submit"
            disabled={loading}
            className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold px-5 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
          >
            {loading ? "Sending OTP..." : "Change Password"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4 max-w-md animate-in fade-in duration-300">
          <p className="text-sm text-muted-foreground">
            An OTP was sent to your email. Enter it below to confirm the password change.
          </p>
          <InputField
            label="6-Digit OTP"
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            maxLength={6}
            pattern="[0-9]{6}"
            required
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep("request")}
              disabled={loading}
              className="h-10 rounded-xl border bg-background text-sm font-medium px-4 hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold px-5 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify & Change"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
    } catch {
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!res.ok) throw new Error();
      toast.success("Settings saved");

      // Instantly update client cache and dispatch live event for sidebar/header
      try {
        if (settings.logoUrl) {
          localStorage.setItem("dinova_shop_logo", settings.logoUrl);
        } else {
          localStorage.removeItem("dinova_shop_logo");
        }
        if (settings.businessName) {
          localStorage.setItem("dinova_shop_name", settings.businessName);
        }
        window.dispatchEvent(
          new CustomEvent("dinova-shop-updated", {
            detail: {
              logoUrl: settings.logoUrl,
              businessName: settings.businessName,
            },
          })
        );
      } catch {}

      // Refresh server components (layout/sidebar) to pick up new logo & name
      router.refresh();
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  function update(field: keyof ShopSettings, value: string | number | boolean | null) {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  }

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure your shop details, ordering options & preferences.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 pb-12">
        {/* Business Info */}
        <section className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 space-y-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Store className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">Business Information</h2>
          </div>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Business name"
              required
              value={settings.businessName}
              onChange={(e) => update("businessName", e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Business type</label>
              <CustomSelect
                value={settings.businessType}
                onChange={(value) => update("businessType", value)}
                options={BUSINESS_TYPES}
              />
            </div>
            <InputField
              label="Phone"
              type="tel"
              value={settings.phone || ""}
              onChange={(e) => update("phone", e.target.value || null)}
              placeholder="Optional contact number"
            />
            <InputField
              label="GST Number"
              value={settings.gstNumber || ""}
              onChange={(e) => update("gstNumber", e.target.value || null)}
              placeholder="Optional GSTIN"
            />
            <InputField
              label="Number of Tables"
              type="number"
              min={1}
              value={settings.numberOfTables}
              onChange={(e) =>
                update(
                  "numberOfTables",
                  Math.max(1, Number.parseInt(e.target.value || "1", 10) || 1)
                )
              }
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Address</label>
            <textarea
              value={settings.address || ""}
              onChange={(e) => update("address", e.target.value || null)}
              placeholder="Shop address (shown on customer page)"
              rows={2}
              className="w-full rounded-2xl border border-input bg-background/50 px-4 py-3 text-sm outline-none resize-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
            />
          </div>
          <ImageUpload
            label="Logo"
            value={settings.logoUrl}
            onChange={(url) => update("logoUrl", url)}
          />
        </section>

        {/* WhatsApp */}
        <section className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 space-y-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
              <Phone className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">WhatsApp Ordering</h2>
          </div>

          <InputField
            label="WhatsApp number"
            required
            type="tel"
            value={settings.whatsappNumber}
            onChange={(e) => update("whatsappNumber", e.target.value)}
            placeholder="91XXXXXXXXXX"
          />
          <p className="text-xs text-muted-foreground">
            Include country code. Customer orders will be sent to this number via WhatsApp.
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order delivery method</label>
            <CustomSelect
              value={settings.orderDeliveryMethod}
              onChange={(value) =>
                update(
                  "orderDeliveryMethod",
                  value as ShopSettings["orderDeliveryMethod"]
                )
              }
              options={DELIVERY_METHODS}
            />
            <p className="text-xs text-muted-foreground">
              Direct mode sends new orders to your live dashboard without opening WhatsApp.
            </p>
          </div>
        </section>

        {/* Subscription */}
        <section className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600">
              <CreditCard className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">Subscription</h2>
          </div>
          {settings.subscription ? (
            <div className="space-y-1.5 text-sm">
              <p>
                Plan: <span className="font-semibold text-foreground">{settings.subscription.plan}</span>
              </p>
              <p className="text-muted-foreground">
                Status: <span className="font-semibold text-primary">{settings.subscription.status}</span>
                {settings.subscription.endDate
                  ? ` · Renews/Expires on ${new Date(settings.subscription.endDate).toLocaleDateString("en-IN")}`
                  : ""}
              </p>
              <p className="text-xs text-muted-foreground pt-1">
                Need more tables or advanced features? Visit Billing to upgrade.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No subscription data available.</p>
          )}
        </section>

        {/* Payment */}
        <section className="rounded-3xl border border-border/60 bg-card p-6 space-y-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600">
              <CreditCard className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">Payment Settings</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="UPI ID"
              value={settings.upiId || ""}
              onChange={(e) => update("upiId", e.target.value || null)}
              placeholder="yourname@upi"
            />
            <InputField
              label="Bank name"
              value={settings.bankName || ""}
              onChange={(e) => update("bankName", e.target.value || null)}
            />
            <InputField
              label="Account holder"
              value={settings.bankAccountHolder || ""}
              onChange={(e) =>
                update("bankAccountHolder", e.target.value || null)
              }
            />
            <InputField
              label="Account number"
              value={settings.bankAccountNumber || ""}
              onChange={(e) =>
                update("bankAccountNumber", e.target.value || null)
              }
            />
            <InputField
              label="IFSC code"
              value={settings.bankIfsc || ""}
              onChange={(e) => update("bankIfsc", e.target.value || null)}
            />
          </div>

          <div className="space-y-3 border-t pt-4">
            <ImageUpload
              label="Payment QR Code Image"
              value={settings.paymentQrImageUrl}
              onChange={(url) => update("paymentQrImageUrl", url)}
            />
            <InputField
              label="Or paste QR Image URL directly"
              value={settings.paymentQrImageUrl || ""}
              onChange={(e) =>
                update("paymentQrImageUrl", e.target.value || null)
              }
              placeholder="https://example.com/qr.png"
            />
          </div>
          <ToggleSwitch
            checked={settings.acceptCash}
            onChange={(v) => update("acceptCash", v)}
            label="Accept cash"
            description="Allow customers to choose cash on delivery/pickup"
          />
        </section>

        {/* Order Form Config */}
        <section className="rounded-3xl border border-border/60 bg-card p-6 space-y-3 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600">
              <Sliders className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">Customer Order Form</h2>
          </div>

          <ToggleSwitch
            checked={settings.requireCustomerName}
            onChange={(v) => update("requireCustomerName", v)}
            label="Require customer name"
          />
          <ToggleSwitch
            checked={settings.requirePhone}
            onChange={(v) => update("requirePhone", v)}
            label="Require phone number"
          />
          <ToggleSwitch
            checked={settings.requireTableNumber}
            onChange={(v) => update("requireTableNumber", v)}
            label="Require table number"
            description="For dine-in restaurants"
          />
          <ToggleSwitch
            checked={settings.requireDeliveryAddress}
            onChange={(v) => update("requireDeliveryAddress", v)}
            label="Require delivery address"
            description="For shops offering delivery"
          />
          <ToggleSwitch
            checked={settings.allowNotes}
            onChange={(v) => update("allowNotes", v)}
            label="Allow order notes"
            description="Let customers add special instructions"
          />
        </section>

        {/* Data Backup & Selective Recovery */}
        <DataBackupSection />

        {/* Security */}
        <ChangePasswordSection />

        {/* System */}
        <section className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600">
              <Cpu className="size-5" />
            </div>
            <h2 className="font-bold text-base text-foreground">System Settings</h2>
          </div>

          <ToggleSwitch
            checked={settings.menuIsLive}
            onChange={(v) => update("menuIsLive", v)}
            label="Menu is live"
            description="When off, customers will see 'menu offline' message"
          />
          <ToggleSwitch
            checked={settings.saveOrdersToDb}
            onChange={(v) => update("saveOrdersToDb", v)}
            label="Save orders to database"
            description="Track orders in the Orders tab (in addition to WhatsApp)"
          />
        </section>

        {/* Save button */}
        <div className="sticky bottom-6 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-purple-600 px-7 text-sm font-bold text-primary-foreground shadow-sm hover:shadow hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Save settings
          </button>
        </div>
      </form>
    </div>
  );
}
