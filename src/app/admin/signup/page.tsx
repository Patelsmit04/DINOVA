"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { ChevronDown, Store, Phone, Mail, Lock, Sparkles, ArrowRight, Loader2 } from "lucide-react";

const BUSINESS_TYPES = [
  "RESTAURANT",
  "CAFE_TEA_STALL",
  "BAKERY",
  "CLOUD_KITCHEN",
  "FOOD_TRUCK",
  "DHABA",
];

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  RESTAURANT: "Restaurant",
  CAFE_TEA_STALL: "Cafe / Tea Stall",
  BAKERY: "Bakery",
  CLOUD_KITCHEN: "Cloud Kitchen",
  FOOD_TRUCK: "Food Truck",
  DHABA: "Dhaba",
};

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState("RESTAURANT");
  const [isTypeOpen, setIsTypeOpen] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const body = {
      businessName: formData.get("businessName"),
      businessType: formData.get("businessType"),
      whatsappNumber: formData.get("whatsappNumber"),
      email: formData.get("email"),
      password: formData.get("password"),
      acceptedTerms: formData.get("acceptedTerms") === "on",
    };

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Signup failed");
        return;
      }

      toast.success("Shop created! Welcome to DINOVA.");
      window.location.href = "/admin";
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-background via-muted/20 to-background px-4 py-12 overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30rem] h-[30rem] bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md space-y-6">
        {/* Logo & Branding Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="p-3 rounded-3xl bg-card border shadow-md relative group">
            <Logo className="w-16 h-16 transition-transform duration-300 group-hover:scale-105" />
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-[0.2em] font-serif text-foreground">DINOVA</h1>
            <p className="text-xs font-semibold text-primary uppercase tracking-widest flex items-center justify-center gap-1">
              <Sparkles className="size-3" /> Launch your restaurant page in minutes
            </p>
          </div>
          <Link
            href="/welcome"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
          >
            <span>New here? See how DINOVA works</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {/* Signup Card */}
        <div className="rounded-[32px] border border-border/60 bg-card/90 backdrop-blur-xl shadow-xl p-8 space-y-6">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-xl font-bold tracking-tight text-foreground">Create your shop</h2>
            <p className="text-sm text-muted-foreground">Start receiving orders directly on WhatsApp.</p>
          </div>

          <form onSubmit={handleSubmit} action="#" method="POST" className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="businessName" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Business name <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Store className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  id="businessName"
                  name="businessName"
                  type="text"
                  placeholder="e.g. Heritage Kitchen"
                  required
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>
            </div>

            <div className="space-y-1.5 relative">
              <label htmlFor="businessType" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Business type
              </label>
              <input type="hidden" name="businessType" value={selectedType} />
              <button
                type="button"
                onClick={() => setIsTypeOpen(!isTypeOpen)}
                className="flex items-center justify-between h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
              >
                <span className="font-medium">{BUSINESS_TYPE_LABELS[selectedType]}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
              </button>

              {isTypeOpen && (
                <div className="absolute z-50 w-full mt-1 bg-card/95 border border-border/60 shadow-2xl rounded-2xl overflow-hidden py-1 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
                  {BUSINESS_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setSelectedType(type);
                        setIsTypeOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors ${selectedType === type ? "bg-primary/10 text-primary font-semibold" : ""
                        }`}
                    >
                      {BUSINESS_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="whatsappNumber" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                WhatsApp number <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  id="whatsappNumber"
                  name="whatsappNumber"
                  type="tel"
                  placeholder="91XXXXXXXXXX"
                  required
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Include country code, e.g. 91XXXXXXXXXX — orders will be sent here.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Email <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Password <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <input
                type="checkbox"
                id="acceptedTerms"
                name="acceptedTerms"
                required
                className="mt-1 size-4 rounded-md border-input bg-background/50 shrink-0 accent-primary cursor-pointer"
              />
              <label htmlFor="acceptedTerms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer select-none">
                I agree to the{" "}
                <Link href="/privacy" className="font-semibold text-primary hover:underline" target="_blank">
                  Terms & Conditions and Privacy Policy
                </Link>.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-2xl bg-gradient-to-r from-primary via-primary to-purple-600 text-primary-foreground font-semibold text-sm shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Creating shop…</span>
                </>
              ) : (
                <>
                  <span>Create my shop</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-border/40 text-center">
            <p className="text-sm text-muted-foreground">
              Already have a shop?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:text-primary/80 underline underline-offset-4 transition-colors"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
