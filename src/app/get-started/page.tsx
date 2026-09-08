"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Store,
  Layers,
  UtensilsCrossed,
  QrCode,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";

interface StepState {
  // Step 1: Restaurant Info
  businessName: string;
  whatsappNumber: string;
  currency: string;
  upiId: string;
  numberOfTables: number;
  slug: string;

  // Step 2: Category
  categoryName: string;
  categoryId: string | null;

  // Step 3: First Dish
  productName: string;
  productPrice: string;
  foodType: string;
  productId: string | null;
}

const PRESET_CATEGORIES = [
  "Chef's Specials",
  "Appetizers & Starters",
  "Main Course",
  "Artisanal Pizzas",
  "Fresh Beverages & Mocktails",
  "Desserts & Sweets",
];

const FOOD_TYPE_OPTIONS = [
  { value: "VEG", label: "Vegetarian 🌱", color: "text-emerald-500" },
  { value: "NON_VEG", label: "Non-Vegetarian 🍗", color: "text-rose-500" },
  { value: "VEGAN", label: "Vegan 🌿", color: "text-green-500" },
  { value: "EGG", label: "Contains Egg 🥚", color: "text-amber-500" },
];

export default function GetStartedWizardPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [state, setState] = useState<StepState>({
    businessName: "",
    whatsappNumber: "",
    currency: "INR",
    upiId: "",
    numberOfTables: 10,
    slug: "",
    categoryName: "Chef's Specials",
    categoryId: null,
    productName: "",
    productPrice: "",
    foodType: "VEG",
    productId: null,
  });

  useEffect(() => {
    async function loadCurrentShop() {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const shop = await res.json();
          setState((prev) => ({
            ...prev,
            businessName: shop.businessName || "",
            whatsappNumber: shop.whatsappNumber || "",
            currency: shop.currency || "INR",
            upiId: shop.upiId || "",
            numberOfTables: shop.numberOfTables || 10,
            slug: shop.slug || "",
          }));
        }
      } catch {
        // Fallback for unauthenticated test view
      } finally {
        setLoading(false);
      }
    }
    loadCurrentShop();
  }, []);

  async function handleNextStep() {
    setSubmitting(true);
    try {
      if (currentStep === 1) {
        if (!state.businessName.trim()) {
          toast.error("Please enter your restaurant or cafe name.");
          setSubmitting(false);
          return;
        }

        // Save shop settings
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessName: state.businessName,
            whatsappNumber: state.whatsappNumber,
            upiId: state.upiId,
            currency: state.currency,
            numberOfTables: Number(state.numberOfTables) || 10,
          }),
        });

        if (res.ok) {
          const updated = await res.json();
          if (updated.slug) setState((prev) => ({ ...prev, slug: updated.slug }));
        }
        setCurrentStep(2);
      } else if (currentStep === 2) {
        if (!state.categoryName.trim()) {
          toast.error("Please enter or choose a category name.");
          setSubmitting(false);
          return;
        }

        // Create category
        const res = await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: state.categoryName }),
        });

        if (res.ok) {
          const cat = await res.json();
          setState((prev) => ({ ...prev, categoryId: cat.id }));
        }
        setCurrentStep(3);
      } else if (currentStep === 3) {
        if (!state.productName.trim() || !state.productPrice) {
          toast.error("Please provide both dish name and price.");
          setSubmitting(false);
          return;
        }

        // Create product
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: state.productName,
            price: parseFloat(state.productPrice) || 0,
            categoryId: state.categoryId || undefined,
            foodType: state.foodType,
            isAvailable: true,
          }),
        });

        if (res.ok) {
          const prod = await res.json();
          setState((prev) => ({ ...prev, productId: prod.id }));
        }
        setCurrentStep(4);
      }
    } catch {
      toast.error("Operation failed. Moving to next step.");
      setCurrentStep((prev) => Math.min(prev + 1, 4));
    } finally {
      setSubmitting(false);
    }
  }

  const steps = [
    { num: 1, title: "Shop Profile", icon: Store },
    { num: 2, title: "First Category", icon: Layers },
    { num: 3, title: "Signature Dish", icon: UtensilsCrossed },
    { num: 4, title: "QR & Launch", icon: QrCode },
  ];

  const menuUrl = typeof window !== "undefined"
    ? `${window.location.origin}/order/${state.slug || "demo"}?table=1`
    : `https://dinova.app/order/${state.slug || "demo"}?table=1`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(menuUrl)}`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background text-foreground py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" />
            <span>DINOVA Setup Wizard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Launch Your Digital Dining Floor
          </h1>
          <p className="text-sm text-muted-foreground">
            Complete these 4 rapid steps to start taking live table orders.
          </p>
        </div>

        {/* Stepper Tabs */}
        <div className="flex items-center justify-between relative">
          <div className="absolute top-1/2 left-0 w-full -translate-y-1/2 h-0.5 bg-border -z-0" />
          {steps.map((s) => {
            const isDone = currentStep > s.num;
            const isCurrent = currentStep === s.num;
            const Icon = s.icon;

            return (
              <div key={s.num} className="relative z-10 flex flex-col items-center">
                <button
                  onClick={() => s.num < currentStep && setCurrentStep(s.num)}
                  disabled={s.num > currentStep}
                  className={`size-10 sm:size-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all ${
                    isDone
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                      : isCurrent
                      ? "bg-primary text-primary-foreground ring-4 ring-primary/20 shadow-lg"
                      : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  {isDone ? <CheckCircle2 className="size-5" /> : <Icon className="size-5" />}
                </button>
                <span
                  className={`mt-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap ${
                    isCurrent ? "text-primary font-bold" : "text-muted-foreground"
                  }`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Step Content Card */}
        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          {/* ─── STEP 1: Restaurant Info ─── */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="border-b pb-4">
                <h2 className="text-lg font-bold">Step 1: Restaurant Identity</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set your public restaurant brand and direct WhatsApp notification number.
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Restaurant / Cafe Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={state.businessName}
                    onChange={(e) => setState({ ...state, businessName: e.target.value })}
                    placeholder="e.g. Bella Italia Trattoria"
                    className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      WhatsApp Order Alert Phone
                    </label>
                    <input
                      type="tel"
                      value={state.whatsappNumber}
                      onChange={(e) => setState({ ...state, whatsappNumber: e.target.value })}
                      placeholder="e.g. 919876543210"
                      className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      UPI ID for QR Payments
                    </label>
                    <input
                      type="text"
                      value={state.upiId}
                      onChange={(e) => setState({ ...state, upiId: e.target.value })}
                      placeholder="e.g. merchant@okhdfcbank"
                      className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Number of Dining Tables
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={state.numberOfTables}
                    onChange={(e) => setState({ ...state, numberOfTables: parseInt(e.target.value, 10) || 1 })}
                    className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ─── STEP 2: First Category ─── */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="border-b pb-4">
                <h2 className="text-lg font-bold">Step 2: Create First Category</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Organize your menu into clear diner sections (e.g. Starters, Mains, Desserts).
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Category Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={state.categoryName}
                    onChange={(e) => setState({ ...state, categoryName: e.target.value })}
                    placeholder="e.g. Chef's Specials"
                    className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                  />
                </div>

                <div>
                  <span className="text-xs font-semibold text-muted-foreground">Or pick a starter category:</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {PRESET_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setState({ ...state, categoryName: cat })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          state.categoryName === cat
                            ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold"
                            : "bg-background hover:bg-muted text-foreground border-border/70"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── STEP 3: First Product ─── */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <div className="border-b pb-4">
                <h2 className="text-lg font-bold">Step 3: Add Your First Signature Dish</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Add a popular item to test ordering under {state.categoryName || "your category"}.
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Dish Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={state.productName}
                    onChange={(e) => setState({ ...state, productName: e.target.value })}
                    placeholder="e.g. Truffle Mushroom Risotto"
                    className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Price (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={state.productPrice}
                      onChange={(e) => setState({ ...state, productPrice: e.target.value })}
                      placeholder="e.g. 299"
                      className="mt-1 w-full h-11 px-4 rounded-xl border bg-background text-sm font-medium focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Dietary Type
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 mt-1">
                      {FOOD_TYPE_OPTIONS.map((ft) => (
                        <button
                          key={ft.value}
                          type="button"
                          onClick={() => setState({ ...state, foodType: ft.value })}
                          className={`px-2 py-2 rounded-xl text-xs font-semibold border transition-all text-left truncate ${
                            state.foodType === ft.value
                              ? "bg-primary/10 border-primary text-primary font-bold"
                              : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {ft.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── STEP 4: QR Preview & Launch ─── */}
          {currentStep === 4 && (
            <div className="space-y-6 text-center animate-in fade-in duration-300">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold">
                <CheckCircle2 className="size-4" />
                <span>Menu Ready & Live!</span>
              </div>

              <div>
                <h2 className="text-xl font-bold">Table 1 Live QR Code</h2>
                <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  Scan this code with your mobile camera to test the customer dining flow directly.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-white border shadow-sm max-w-[280px] mx-auto">
                <img
                  src={qrImageUrl}
                  alt="Table 1 QR Code"
                  className="size-52 rounded-xl object-contain"
                />
                <span className="mt-3 text-xs font-bold text-slate-900 tracking-wider uppercase">
                  Table 1 · {state.businessName || "DINOVA"}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={menuUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto h-11 px-5 rounded-2xl border border-border bg-card hover:bg-muted text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <ExternalLink className="size-4" />
                  <span>Preview Customer Menu</span>
                </a>
                <Link
                  href="/admin"
                  className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-primary/20 transition-all"
                >
                  <Zap className="size-4" />
                  <span>Enter Admin Dashboard</span>
                </Link>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          {currentStep < 4 && (
            <div className="flex items-center justify-between pt-4 border-t border-border/70">
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => Math.max(prev - 1, 1))}
                disabled={currentStep === 1 || submitting}
                className="h-10 px-4 rounded-xl border text-xs font-semibold hover:bg-muted transition-colors disabled:opacity-30 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleNextStep}
                disabled={submitting}
                className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold shadow-md shadow-primary/20 inline-flex items-center gap-2 transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <span>Next Step</span>
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
