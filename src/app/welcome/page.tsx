"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import {
  ArrowRight,
  Smartphone,
  ChefHat,
  ReceiptText,
  Printer,
  CheckCircle2,
  Zap,
  QrCode,
  ShieldCheck,
  CreditCard,
  Flame,
  Store,
  Layers,
  FileSpreadsheet,
  Volume2,
  Plus,
  Minus,
  Check,
  Percent,
  Sliders,
  HelpCircle,
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  ArrowUp,
  Laptop,
  CheckCheck,
  LogIn,
  UserPlus,
  Users,
  ShoppingCart,
  Star,
  Brain,
  Sparkles,
  BarChart3,
  Target,
} from "lucide-react";

const SAMPLE_DISHES = [
  {
    id: "arancini",
    name: "Truffle Mushroom Arancini",
    category: "starters",
    price: 490,
    type: "VEG",
    desc: "Crispy risotto balls filled with wild mushrooms, truffle emulsion, and aged parmesan.",
  },
  {
    id: "pizza",
    name: "Prosciutto Wood-Fired Pizza",
    category: "mains",
    price: 790,
    type: "NON-VEG",
    desc: "San Marzano sauce, fresh fior di latte, aged prosciutto di Parma, and wild arugula.",
  },
  {
    id: "tiramisu",
    name: "Classic Espresso Tiramisu",
    category: "desserts",
    price: 390,
    type: "VEG",
    desc: "Savoiardi ladyfingers soaked in single-origin espresso, whipped mascarpone, dark cocoa.",
  },
  {
    id: "spritz",
    name: "Sparkling Citrus Spritz",
    category: "beverages",
    price: 320,
    type: "VEG",
    desc: "Sicilian blood orange, sparkling artisanal soda, crushed rosemary, fresh lime.",
  },
];

export default function WelcomeIntroPage() {
  // Interactive Customer Menu Simulator State
  const [selectedCategory, setSelectedCategory] = useState("starters");
  const [cartItems, setCartItems] = useState<Record<string, number>>({ arancini: 1, pizza: 1 });
  
  // Interactive KDS Order Simulator State
  const [kdsStage, setKdsStage] = useState<"pending" | "preparing" | "ready">("preparing");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Interactive Printing State
  const [receiptWidth, setReceiptWidth] = useState<"80mm" | "58mm">("80mm");

  // Interactive ROI Calculator State
  const [tablesCount, setTablesCount] = useState<number>(15);
  const [avgOrderValue, setAvgOrderValue] = useState<number>(850);
  const [ordersPerDay, setOrdersPerDay] = useState<number>(65);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddToCart = (dishId: string) => {
    setCartItems((prev) => ({
      ...prev,
      [dishId]: (prev[dishId] || 0) + 1,
    }));
  };

  const handleRemoveFromCart = (dishId: string) => {
    setCartItems((prev) => {
      const updated = { ...prev };
      if (updated[dishId] > 1) {
        updated[dishId] -= 1;
      } else {
        delete updated[dishId];
      }
      return updated;
    });
  };

  // Cart total calculations
  const totalCartCount = Object.values(cartItems).reduce((sum, qty) => sum + qty, 0);
  const totalCartAmount = Object.entries(cartItems).reduce((sum, [id, qty]) => {
    const dish = SAMPLE_DISHES.find((d) => d.id === id);
    return sum + (dish ? dish.price * qty : 0);
  }, 0);

  // ROI calculations
  const monthlyRevenue = ordersPerDay * avgOrderValue * 30;
  const savedAggregatorCommission = Math.round(monthlyRevenue * 0.025);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary relative overflow-x-hidden">
      
      {/* Top Header */}
      <header className="px-3 sm:px-6 lg:px-12 py-3 sm:py-4 flex items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50 transition-all">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
          <div className="p-1 sm:p-1.5 rounded-xl sm:rounded-2xl bg-card border border-border/60 shadow-md group-hover:scale-105 transition-all shrink-0">
            <Logo className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <span className="font-serif tracking-widest text-base sm:text-lg font-bold text-foreground truncate">DINOVA</span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href="/login"
            className="inline-flex h-8 sm:h-9 items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-border bg-card px-2.5 sm:px-4 text-[11px] sm:text-xs md:text-sm font-medium text-foreground hover:bg-muted transition-all"
          >
            <LogIn className="size-3 sm:size-3.5" />
            <span>Sign In</span>
          </Link>
          <Link
            href="/admin/signup"
            className="inline-flex h-8 sm:h-9 items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-3 sm:px-5 text-[11px] sm:text-xs md:text-sm font-semibold text-primary-foreground shadow-xs hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <UserPlus className="size-3 sm:size-3.5" />
            <span>Sign Up Free</span>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-24 sm:space-y-32">
        
        {/* ========================================================================= */}
        {/* HERO SECTION (Deliberate Asymmetric Editorial Layout) */}
        {/* ========================================================================= */}
        <section className="animate-in fade-in slide-in-from-bottom-6 duration-700">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Editorial Headline & Actions */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3.5 py-1 text-xs font-medium text-foreground">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Contactless Ordering &amp; Point-of-Sale System</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif tracking-tight text-foreground leading-[1.12]">
                Turn every dining table into an <span className="italic font-normal text-primary">instant checkout.</span>
              </h1>

              <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl">
                Zero app downloads for your diners. Instant order dispatch to kitchen displays or staff WhatsApp. Direct UPI settlement into your restaurant bank account with 0% middleman commission.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/admin/signup"
                  className="inline-flex h-12 sm:h-13 items-center justify-center gap-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-6 sm:px-8 text-sm sm:text-base font-semibold shadow-sm hover:shadow active:scale-[0.98] transition-all"
                >
                  <span>Launch Your Restaurant Free</span>
                  <ArrowRight className="size-4 sm:size-5" />
                </Link>
                <Link
                  href="/order/la-terrazza-demo"
                  target="_blank"
                  className="inline-flex h-12 sm:h-13 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 sm:px-7 text-sm sm:text-base font-medium text-foreground hover:bg-muted transition-all shadow-xs"
                >
                  <Smartphone className="size-4 sm:size-5 text-primary" />
                  <span>Live Guest Menu</span>
                  <ExternalLink className="size-3.5 text-muted-foreground ml-1" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-emerald-500" /> 14-Day Free Trial</span>
                <span className="flex items-center gap-1.5"><Zap className="size-4 text-amber-500" /> Live in 4 Minutes</span>
                <span className="flex items-center gap-1.5"><Percent className="size-4 text-primary" /> 0% Transaction Commission</span>
              </div>

              <p className="text-xs text-muted-foreground pt-1">
                Already managing a restaurant?{" "}
                <Link href="/login" className="text-primary font-semibold hover:underline underline-offset-4">
                  Sign In to Dashboard →
                </Link>
              </p>
            </div>

            {/* Right Column: Interactive Table Tent Mockup Visual Anchor */}
            <div className="lg:col-span-5 w-full flex justify-center lg:justify-end">
              <div className="w-full max-w-sm rounded-3xl border border-border/80 bg-card p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between border-b pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      T3
                    </div>
                    <div>
                      <p className="font-serif font-bold text-sm text-foreground">Table #3 Tent Card</p>
                      <p className="text-[10px] text-muted-foreground">La Terrazza Bistro</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <span className="size-1.5 rounded-full bg-emerald-500 animate-ping" />
                    Active QR
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-muted/40 border border-border/60 text-center space-y-3">
                  <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-200">
                    <QrCode className="size-28 text-slate-900" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-foreground">Scan with Camera to Order</p>
                    <p className="text-[10px] text-muted-foreground">Safari · Chrome · Samsung Internet</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                    <p className="font-bold text-foreground">1-Tap UPI</p>
                    <p className="text-[10px] text-muted-foreground">Direct bank deposit</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-muted/30 border border-border/60">
                    <p className="font-bold text-foreground">Live KDS</p>
                    <p className="text-[10px] text-muted-foreground">Instant audio chime</p>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* 4-Pillar Architectural Feature Rail */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-10 text-left">
            <button
              onClick={() => scrollToSection("customer")}
              className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 transition-all group space-y-1.5 shadow-xs text-left"
            >
              <p className="text-[10px] font-mono font-bold text-primary">01 / EXPERIENCE</p>
              <p className="font-bold text-sm text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                <span>Guest QR Menu</span>
                <ArrowRight className="size-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p className="text-[11px] text-muted-foreground line-clamp-1">Zero downloads, multi-round cart</p>
            </button>

            <button
              onClick={() => scrollToSection("kitchen")}
              className="p-4 rounded-2xl border border-border/80 bg-card hover:border-amber-500/50 transition-all group space-y-1.5 shadow-xs text-left"
            >
              <p className="text-[10px] font-mono font-bold text-amber-500">02 / OPERATIONS</p>
              <p className="font-bold text-sm text-foreground group-hover:text-amber-500 transition-colors flex items-center justify-between">
                <span>Kitchen KDS</span>
                <ArrowRight className="size-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p className="text-[11px] text-muted-foreground line-clamp-1">5-stage lifecycle with audio chime</p>
            </button>

            <button
              onClick={() => scrollToSection("billing")}
              className="p-4 rounded-2xl border border-border/80 bg-card hover:border-blue-500/50 transition-all group space-y-1.5 shadow-xs text-left"
            >
              <p className="text-[10px] font-mono font-bold text-blue-500">03 / PAYMENTS</p>
              <p className="font-bold text-sm text-foreground group-hover:text-blue-500 transition-colors flex items-center justify-between">
                <span>Direct UPI Billing</span>
                <ArrowRight className="size-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p className="text-[11px] text-muted-foreground line-clamp-1">Pre-filled deep-links, 0% cut</p>
            </button>

            <button
              onClick={() => scrollToSection("printing")}
              className="p-4 rounded-2xl border border-border/80 bg-card hover:border-purple-500/50 transition-all group space-y-1.5 shadow-xs text-left"
            >
              <p className="text-[10px] font-mono font-bold text-purple-500">04 / HARDWARE</p>
              <p className="font-bold text-sm text-foreground group-hover:text-purple-500 transition-colors flex items-center justify-between">
                <span>Thermal POS Printing</span>
                <ArrowRight className="size-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p className="text-[11px] text-muted-foreground line-clamp-1">80mm, 58mm &amp; A4 compatibility</p>
            </button>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* VERTICAL CONTINUOUS FEATURES SHOWCASE */}
        {/* ========================================================================= */}
        <div className="space-y-24 sm:space-y-36">

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 01: Customer Experience (Interactive Live Simulator) */}
          {/* ----------------------------------------------------------------------- */}
          <section id="customer" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Explanatory Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <QrCode className="size-4" /> Feature 01 · Guest Digital Menu
                </div>
                
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  Instant QR menu without waiting for a printed book
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  Guests simply point their iPhone or Android camera at your table tent QR code. Within 1 second, your curated digital menu loads with high-resolution food imagery, live inventory, and multi-round ordering.
                </p>

                <div className="grid sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
                    <p className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-500" /> Zero App Downloads
                    </p>
                    <p className="text-[11px] text-muted-foreground">Runs natively in Safari, Chrome, Samsung Internet.</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
                    <p className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-500" /> Multi-Round Dining
                    </p>
                    <p className="text-[11px] text-muted-foreground">Order starters first, desserts later on the same tab.</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
                    <p className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-500" /> Dietary Filtering
                    </p>
                    <p className="text-[11px] text-muted-foreground">Instant 1-tap toggles for 100% Pure Veg, Vegan, Gluten-Free.</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
                    <p className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-emerald-500" /> Live Table Sync
                    </p>
                    <p className="text-[11px] text-muted-foreground">Every table gets a unique QR token to prevent mix-ups.</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between text-xs">
                  <span className="font-semibold text-primary">👉 Click dishes on the phone to test live cart updates!</span>
                </div>
              </div>

              {/* Right Column: Live Interactive Smartphone Simulator */}
              <div className="lg:col-span-6 flex justify-center w-full min-w-0">
                <div className="w-full max-w-[340px] rounded-[32px] sm:rounded-[42px] border-4 sm:border-[6px] border-slate-900 bg-white p-3 sm:p-4 shadow-2xl space-y-3 font-sans text-slate-900 relative">
                  
                  {/* Dynamic Island / Speaker Notch */}
                  <div className="flex items-center justify-between px-3 pt-1 text-[11px] text-slate-600 font-semibold">
                    <span className="font-bold font-mono">9:41</span>
                    <div className="w-20 h-4 bg-slate-900 rounded-full border border-slate-900 mx-auto flex items-center justify-center">
                      <div className="size-2 rounded-full bg-slate-800" />
                    </div>
                    <span className="font-mono">5G 100%</span>
                  </div>

                  {/* Header Bar */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">D</div>
                      <div>
                        <p className="font-bold text-xs text-slate-900">La Terrazza Bistro</p>
                        <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                          <span className="size-1.5 rounded-full bg-emerald-500 animate-ping" /> Table #3 · Dining Active
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                      Open Tab
                    </span>
                  </div>

                  {/* Interactive Category Chips */}
                  <div className="flex gap-1.5 overflow-x-auto scrollbar-none text-[11px] pb-1">
                    {["starters", "mains", "desserts", "beverages"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1 rounded-xl font-bold capitalize transition-all shrink-0 ${
                          selectedCategory === cat
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Dish List */}
                  <div className="space-y-2.5">
                    {SAMPLE_DISHES.filter((d) => d.category === selectedCategory).map((dish) => {
                      const qty = cartItems[dish.id] || 0;
                      return (
                        <div key={dish.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 transition-all hover:border-slate-300 shadow-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${dish.type === "VEG" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>
                                {dish.type}
                              </span>
                              <p className="font-bold text-xs text-slate-900 mt-1">{dish.name}</p>
                              <p className="text-[10px] text-slate-500 line-clamp-1">{dish.desc}</p>
                            </div>
                            <p className="font-bold text-xs text-emerald-600 font-mono">₹{dish.price}</p>
                          </div>

                          <div className="flex items-center justify-end pt-1">
                            {qty > 0 ? (
                              <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-2 py-1 border border-slate-200">
                                <button
                                  onClick={() => handleRemoveFromCart(dish.id)}
                                  className="size-5 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-colors"
                                >
                                  <Minus className="size-3" />
                                </button>
                                <span className="font-bold text-xs text-slate-900 min-w-4 text-center font-mono">{qty}</span>
                                <button
                                  onClick={() => handleAddToCart(dish.id)}
                                  className="size-5 rounded-lg bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors"
                                >
                                  <Plus className="size-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleAddToCart(dish.id)}
                                className="px-3 py-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[11px] flex items-center gap-1 shadow-xs"
                              >
                                <Plus className="size-3" /> Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Interactive Dynamic Floating Cart Pill */}
                  {totalCartCount > 0 ? (
                    <div className="p-3 rounded-xl bg-primary text-primary-foreground flex items-center justify-between text-xs font-bold shadow-lg animate-in zoom-in-95 duration-200">
                      <div className="flex items-center gap-2">
                        <ShoppingBag className="size-4" />
                        <span>{totalCartCount} {totalCartCount === 1 ? "Item" : "Items"}</span>
                      </div>
                      <span className="font-mono">₹{totalCartAmount} · Send Order →</span>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-center text-xs text-slate-500">
                      Tap &quot;+ Add&quot; on dishes to populate cart
                    </div>
                  )}

                </div>
              </div>
            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 02: Live KDS & Kitchen Pipeline */}
          {/* ----------------------------------------------------------------------- */}
          <section id="kitchen" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column (Desktop): Interactive KDS Workstation Preview */}
              <div className="lg:col-span-6 order-2 lg:order-1 rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xl space-y-4 font-sans text-slate-900 text-xs w-full min-w-0">
                {/* Control bar */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-emerald-500 animate-ping" />
                    <span className="font-bold text-slate-900">Live Kitchen Display System (KDS)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      className={`p-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all ${soundEnabled ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"}`}
                    >
                      <Volume2 className="size-3" />
                      <span>{soundEnabled ? "Audio Chime ON" : "Muted"}</span>
                    </button>
                  </div>
                </div>

                {/* Simulated Order Card with Interactive Stage Progression */}
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-amber-600 text-sm">Order #104 · Table 3</span>
                        <p className="text-[10px] text-slate-500">Placed 01:42m ago</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-xl font-bold text-[10px] uppercase font-mono border ${
                        kdsStage === "pending"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : kdsStage === "preparing"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}>
                        Stage: {kdsStage}
                      </span>
                    </div>

                    {/* Order items */}
                    <div className="space-y-1 bg-white p-2.5 rounded-xl border border-slate-200 text-[11px] shadow-xs">
                      <div className="flex justify-between text-slate-800 font-medium">
                        <span>2x Truffle Mushroom Arancini</span>
                        <span className="text-emerald-600 font-mono font-bold">₹980</span>
                      </div>
                      <div className="flex justify-between text-slate-800 font-medium">
                        <span>1x Prosciutto Wood-Fired Pizza</span>
                        <span className="text-emerald-600 font-mono font-bold">₹790</span>
                      </div>
                    </div>

                    {/* Interactive Action Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        onClick={() => setKdsStage("pending")}
                        className={`py-1.5 rounded-xl font-bold text-[10px] transition-all border ${kdsStage === "pending" ? "bg-amber-500 text-white border-amber-400 shadow-xs" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"}`}
                      >
                        1. Pending
                      </button>
                      <button
                        onClick={() => setKdsStage("preparing")}
                        className={`py-1.5 rounded-xl font-bold text-[10px] transition-all border ${kdsStage === "preparing" ? "bg-blue-600 text-white border-blue-500 shadow-xs" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"}`}
                      >
                        2. Cooking
                      </button>
                      <button
                        onClick={() => setKdsStage("ready")}
                        className={`py-1.5 rounded-xl font-bold text-[10px] transition-all border ${kdsStage === "ready" ? "bg-emerald-600 text-white border-emerald-500 shadow-xs" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"}`}
                      >
                        3. Ready ✓
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between shadow-xs">
                  <span>💡 Customer order tracking page auto-updates in real-time</span>
                  <span className="text-emerald-600 font-bold">Auto 3.5s Sync</span>
                </div>
              </div>

              {/* Right Column: Explanatory Copy */}
              <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 font-bold text-xs">
                  <Flame className="size-4" /> Feature 02 · Kitchen Operations
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  Seamless kitchen dispatch with zero lost paper tickets
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  Orders appear instantly with synthesized audio chime notifications. Staff can run the display on any tablet, iPad, or Android TV in the kitchen, or route orders directly into a staff WhatsApp group.
                </p>

                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Real-time Audio Chimes:</strong> Kitchen receives audible notifications the split-second a customer places an order.</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>5-Stage Lifecycle:</strong> Track every dish from Pending → Preparing → Ready → Served → Settled.</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Live Order Tracking for Guests:</strong> Diners see their order status progress live on their phones.</span>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 03: Instant Payments & UPI */}
          {/* ----------------------------------------------------------------------- */}
          <section id="billing" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column: Explanatory Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 font-bold text-xs">
                  <CreditCard className="size-4" /> Feature 03 · Direct UPI & Settlements
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  Pre-filled UPI links with 0% payment gateway commission
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  Say goodbye to typing the wrong bill amount or waiting 3 days for aggregator payouts. DINOVA generates pre-filled UPI deep-links and dynamic QR codes that send 100% of the funds straight to your restaurant&apos;s bank account.
                </p>

                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Pre-filled Amount:</strong> Clicking GPay, PhonePe, or Paytm automatically fills the exact invoice total.</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Consolidated Multi-Order Bills:</strong> Merges multiple rounds into a single master invoice with itemized GST breakdown.</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>&quot;I&apos;ve Paid&quot; Notification:</strong> Guests tap once after paying; staff confirms and settles the table with one click.</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Bill & Payment Card Mockup */}
              <div className="lg:col-span-6 flex justify-center">
                <div className="w-full max-w-sm rounded-3xl border border-border/80 bg-card p-6 shadow-xl space-y-5">
                  <div className="flex justify-between items-center border-b pb-3">
                    <div>
                      <p className="font-bold text-sm text-foreground">Tax Invoice #DIN-0042</p>
                      <p className="text-xs text-muted-foreground">Table 3 · 2 Orders Consolidated</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold text-xs">
                      Payment Due
                    </span>
                  </div>

                  {/* Bill Items */}
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>2x Truffle Mushroom Arancini</span>
                      <span className="font-mono">₹980.00</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>1x Wood-Fired Prosciutto Pizza</span>
                      <span className="font-mono">₹790.00</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>GST (5% CGST+SGST)</span>
                      <span className="font-mono">₹88.50</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-2 border-t text-foreground">
                      <span>Grand Total</span>
                      <span className="text-primary font-mono text-base">₹1,858.50</span>
                    </div>
                  </div>

                  {/* UPI Apps Strip */}
                  <div className="space-y-2 pt-2">
                    <div className="p-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs text-center shadow-xs flex items-center justify-center gap-2">
                      <CreditCard className="size-4" />
                      <span>Pay ₹1,858.50 via UPI (GPay / PhonePe / Paytm)</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs text-center shadow-xs flex items-center justify-center gap-1.5">
                      <Check className="size-3.5" />
                      <span>✓ I&apos;ve Paid (Notify Staff)</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-center text-muted-foreground">
                    🔒 Direct peer-to-merchant settlement • Zero third-party fees
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 04: Receipt & Thermal Printing */}
          {/* ----------------------------------------------------------------------- */}
          <section id="printing" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column (Desktop): Interactive Thermal Receipt Simulator */}
              <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col items-center space-y-4">
                {/* Width selector toggle */}
                <div className="flex items-center gap-2 bg-muted/60 p-1 rounded-xl border border-border/60 text-xs font-bold">
                  <button
                    onClick={() => setReceiptWidth("80mm")}
                    className={`px-3 py-1 rounded-lg transition-all ${receiptWidth === "80mm" ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}
                  >
                    80mm Thermal (Standard)
                  </button>
                  <button
                    onClick={() => setReceiptWidth("58mm")}
                    className={`px-3 py-1 rounded-lg transition-all ${receiptWidth === "58mm" ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}
                  >
                    58mm Thermal (Compact)
                  </button>
                </div>

                {/* Thermal Receipt Paper Card */}
                <div
                  className={`rounded-2xl border border-border/80 bg-card p-6 shadow-xl font-mono text-[11px] space-y-3 text-foreground transition-all duration-300 ${
                    receiptWidth === "80mm" ? "w-full max-w-[310px]" : "w-full max-w-[250px]"
                  }`}
                >
                  <div className="text-center space-y-0.5 border-b border-dashed border-border pb-3">
                    <p className="font-bold text-sm tracking-wider">LA TERRAZZA BISTRO</p>
                    <p className="text-[10px] text-muted-foreground">GSTIN: 27AABCU9603R1ZM</p>
                    <p className="text-[10px] text-muted-foreground">Table 3 · Bill #DIN-0042</p>
                  </div>

                  <div className="space-y-1.5 border-b border-dashed border-border pb-3">
                    <div className="flex justify-between">
                      <span>2x Truffle Arancini</span>
                      <span>Rs. 980.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>1x Wood-Fired Pizza</span>
                      <span>Rs. 790.00</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal:</span>
                      <span>Rs. 1770.00</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>GST (5%):</span>
                      <span>Rs. 88.50</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-border">
                      <span>TOTAL:</span>
                      <span>Rs. 1858.50</span>
                    </div>
                  </div>

                  <p className="text-[9px] text-center text-muted-foreground pt-2">*** Thank You! Visit Again ***</p>
                </div>
              </div>

              {/* Right Column: Explanatory Copy */}
              <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 font-bold text-xs">
                  <Printer className="size-4" /> Feature 04 · Hardware Compatibility
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  Works with your existing thermal and A4 printers
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  No need to purchase expensive proprietary POS hardware. DINOVA connects directly to standard thermal receipt printers via USB, Bluetooth, or WiFi, plus standard A4 desktop printers for QR cards.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-2 text-center">
                  <div className="p-3.5 rounded-2xl border bg-muted/40 space-y-1">
                    <FileSpreadsheet className="size-5 text-primary mx-auto" />
                    <p className="font-bold text-xs text-foreground">Standard A4</p>
                    <p className="text-[10px] text-muted-foreground">QR Tent Cards & Tax Invoices</p>
                  </div>
                  <div className="p-3.5 rounded-2xl border bg-muted/40 space-y-1">
                    <ReceiptText className="size-5 text-emerald-500 mx-auto" />
                    <p className="font-bold text-xs text-foreground">80mm / 58mm</p>
                    <p className="text-[10px] text-muted-foreground">USB Wired Kitchen KOTs</p>
                  </div>
                  <div className="p-3.5 rounded-2xl border bg-muted/40 space-y-1">
                    <Smartphone className="size-5 text-purple-500 mx-auto" />
                    <p className="font-bold text-xs text-foreground">Bluetooth 5.0</p>
                    <p className="text-[10px] text-muted-foreground">Phone & Tablet Pairing</p>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 05: 4-Minute Onboarding Checklist */}
          {/* ----------------------------------------------------------------------- */}
          <section id="setup" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Column: Explanatory Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <Zap className="size-4" /> Feature 05 · Fast Onboarding
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  Launch your restaurant menu in 4 simple minutes
                </h2>

                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  We engineered DINOVA specifically for busy restaurant founders. No software installation, no complex terminal setup, no multi-week onboarding delays.
                </p>

                <div className="space-y-3">
                  <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-muted/40 border border-border/60">
                    <div className="size-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">1</div>
                    <div>
                      <p className="font-bold text-xs text-foreground">Sign Up & Shop Profile (30 seconds)</p>
                      <p className="text-xs text-muted-foreground">Enter business name, WhatsApp number, and restaurant type.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-muted/40 border border-border/60">
                    <div className="size-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">2</div>
                    <div>
                      <p className="font-bold text-xs text-foreground">Add Menu Dishes or AI Import (90 seconds)</p>
                      <p className="text-xs text-muted-foreground">Type items manually or upload a menu photo for automatic extraction.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-muted/40 border border-border/60">
                    <div className="size-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">3</div>
                    <div>
                      <p className="font-bold text-xs text-foreground">Download & Place Table QR Stands (60 seconds)</p>
                      <p className="text-xs text-muted-foreground">Generate printable table cards with pre-assigned table numbers.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Launch Card */}
              <div className="lg:col-span-6 flex justify-center">
                <div className="w-full max-w-sm rounded-3xl border border-border/80 bg-card p-8 shadow-xl text-center space-y-6">
                  <div className="size-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Store className="size-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-serif font-bold text-xl text-foreground">Ready to take your first live order?</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Designed for single-location bistros, busy cafes, and multi-station kitchens.
                    </p>
                  </div>
                  <Link
                    href="/admin/signup"
                    className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm shadow-xs transition-all"
                  >
                    <span>Create Your Free Account</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>

            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 05.5: DINOVA AI Analyst */}
          {/* ----------------------------------------------------------------------- */}
          <section className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-6 sm:space-y-8 relative overflow-hidden">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">

              {/* Left Column: Explanatory Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 font-bold text-xs">
                  <Brain className="size-4" /> AI-Powered Intelligence
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground leading-tight">
                  DINOVA AI Analyst: Your Restaurant&apos;s Business Intelligence Engine
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Not a generic chatbot &mdash; a restaurant-specific AI analyst that combines deterministic analytics with strategic AI advisory.
                  Get executive-grade insights, product classifications, anomaly detection, and tactical growth strategies backed by your real data.
                </p>

                <div className="space-y-3">
                  {[
                    { icon: Sparkles, label: "Deep AI Analysis with executive summary, observations & action plans" },
                    { icon: BarChart3, label: "Automatic product classification: STAR, GROWTH, AT RISK, DEAD" },
                    { icon: Target, label: "Revenue forecasting, anomaly detection & combo opportunities" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
                        <item.icon className="size-4 text-violet-600 dark:text-violet-400" />
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Interactive Preview */}
              <div className="lg:col-span-6">
                <div className="rounded-3xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/5 via-fuchsia-500/3 to-transparent overflow-hidden">
                  <div className="flex">
                    <div className="w-1.5 bg-gradient-to-b from-violet-500 to-fuchsia-500 shrink-0" />
                    <div className="flex-1 p-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <Sparkles className="size-4 text-violet-500" />
                        <span className="font-bold text-sm">AI Executive Summary</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 font-bold border border-violet-500/20">Powered by AI</span>
                      </div>
                      <p className="text-xs text-foreground/80 leading-relaxed">
                        Your restaurant generated ₹52,340 across 78 orders this period with an AOV of ₹671. Revenue is up +18.2% compared to the previous period, driven primarily by your STAR products. Key growth opportunity: your Evening time slot is underperforming by 23% compared to Lunch peak.
                      </p>
                      <div className="space-y-2">
                        {[
                          { label: "HIGH", title: "Strong Revenue Momentum", color: "bg-red-500/10 text-red-600 border-red-500/20" },
                          { label: "MEDIUM", title: "Menu Concentration Risk", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
                        ].map((obs, i) => (
                          <div key={i} className="rounded-xl bg-card/80 border border-border/40 p-3 flex items-center gap-2">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${obs.color}`}>{obs.label}</span>
                            <span className="text-xs font-medium">{obs.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 06: Interactive ROI & Table Calculator */}
          {/* ----------------------------------------------------------------------- */}
          <section id="calculator" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-10 relative overflow-hidden">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs">
                <Sliders className="size-4" /> Feature 06 · Interactive Savings Calculator
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground">
                See how much you save with DINOVA
              </h2>
              <p className="text-muted-foreground text-xs sm:text-sm">
                Aggregators and legacy POS systems take 2% to 3% on every order. DINOVA charges a flat fee with 0% commission.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-center max-w-4xl mx-auto">
              {/* Sliders Area */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Number of Dining Tables</span>
                    <span className="text-primary font-mono text-sm">{tablesCount} Tables</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={tablesCount}
                    onChange={(e) => setTablesCount(Number(e.target.value))}
                    className="w-full h-2 rounded-lg bg-muted accent-primary cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Average Order Value</span>
                    <span className="text-primary font-mono text-sm">₹{avgOrderValue}</span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={3000}
                    step={50}
                    value={avgOrderValue}
                    onChange={(e) => setAvgOrderValue(Number(e.target.value))}
                    className="w-full h-2 rounded-lg bg-muted accent-primary cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Daily Orders Volume</span>
                    <span className="text-primary font-mono text-sm">{ordersPerDay} Orders / day</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={300}
                    step={5}
                    value={ordersPerDay}
                    onChange={(e) => setOrdersPerDay(Number(e.target.value))}
                    className="w-full h-2 rounded-lg bg-muted accent-primary cursor-pointer"
                  />
                </div>
              </div>

              {/* Savings Results Card */}
              <div className="lg:col-span-5 rounded-3xl border border-border/80 bg-card p-6 shadow-lg space-y-4 text-center">
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Estimated Monthly Savings</p>
                <p className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-mono text-emerald-500">
                  ₹{savedAggregatorCommission.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-muted-foreground">
                  Saved every month by eliminating third-party commission cuts.
                </p>
                <div className="pt-2 border-t border-border/60 text-xs text-left space-y-1.5 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Est. Monthly Sales:</span>
                    <span className="font-mono font-bold text-foreground">₹{monthlyRevenue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recommended Plan:</span>
                    <span className="font-bold text-primary">{tablesCount > 25 ? "Enterprise (₹299/mo)" : tablesCount > 10 ? "Pro Plan (₹249/mo)" : "Starter Plan (₹149/mo)"}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 07: Transparent Plans & Pricing */}
          {/* ----------------------------------------------------------------------- */}
          <section id="pricing" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-10">
            <div className="text-center max-w-xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs">
                <Layers className="size-4" /> Feature 07 · Simple Plans
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground">
                Predictable, honest pricing for any restaurant
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                All plans include a full 14-day free trial. Upgrade, downgrade, or cancel anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Starter */}
              <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-5 shadow-sm flex flex-col justify-between hover:border-border transition-all">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg text-foreground">Starter</h3>
                    <div className="flex items-baseline gap-1 pt-1">
                      <span className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground">₹149</span>
                      <span className="text-xs text-muted-foreground font-semibold">/month</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 space-y-2.5 text-xs">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>Up to 10 Table QR Codes</span>
                    </p>
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>1 Concurrent Device</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Digital Menu & WhatsApp Orders</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>KDS (Kitchen Display System)</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Basic Product Insights</span>
                    </p>
                  </div>
                </div>

                <Link
                  href="/admin/signup"
                  className="w-full h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors shadow-xs"
                >
                  Subscribe to Starter
                </Link>
              </div>

              {/* Pro */}
              <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-5 shadow-sm flex flex-col justify-between hover:border-border transition-all">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg text-foreground">Pro</h3>
                    <div className="flex items-baseline gap-1 pt-1">
                      <span className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground">₹249</span>
                      <span className="text-xs text-muted-foreground font-semibold">/month</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 space-y-2.5 text-xs">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>Up to 25 Table QR Codes</span>
                    </p>
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>2 Concurrent Devices</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Digital Menu & WhatsApp Orders</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>KDS (Kitchen Display System)</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Advanced Sales & Revenue Analytics</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Custom Tax Configurations</span>
                    </p>
                  </div>
                </div>

                <Link
                  href="/admin/signup"
                  className="w-full h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors shadow-xs"
                >
                  Subscribe to Pro
                </Link>
              </div>

              {/* Enterprise (Recommended) */}
              <div className="rounded-3xl border-2 border-primary bg-card p-6 space-y-5 shadow-lg flex flex-col justify-between relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground font-bold text-[10px] uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                  <Star className="size-3 fill-primary-foreground" />
                  <span>RECOMMENDED</span>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg text-foreground">Enterprise</h3>
                    <div className="flex items-baseline gap-1 pt-1">
                      <span className="text-3xl sm:text-4xl font-extrabold font-mono text-foreground">₹299</span>
                      <span className="text-xs text-muted-foreground font-semibold">/month</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 space-y-2.5 text-xs">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>Unlimited Table QR Codes</span>
                    </p>
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <Zap className="size-3.5 text-primary shrink-0" />
                      <span>5 Concurrent Devices</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Digital Menu & WhatsApp Orders</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>KDS Mode & Live Table Map</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Advanced Sales & Revenue Analytics</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Custom Tax Configurations</span>
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Check className="size-3.5 text-emerald-500 shrink-0" />
                      <span>Priority 24/7 Support</span>
                    </p>
                  </div>
                </div>

                <Link
                  href="/admin/signup"
                  className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center justify-center shadow-xs hover:scale-[1.01] active:scale-[0.99] transition-all"
                >
                  Start Free Trial
                </Link>
              </div>
            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* FEATURE 08: Frequently Asked Questions */}
          {/* ----------------------------------------------------------------------- */}
          <section id="faq" className="scroll-mt-28 rounded-3xl border border-border/80 bg-card p-6 sm:p-10 md:p-12 shadow-sm space-y-8">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-xs">
                <HelpCircle className="size-4" /> Feature 08 · Merchant Questions
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight text-foreground">Frequently Asked Questions</h2>
            </div>

            <div className="max-w-3xl mx-auto space-y-3">
              {[
                {
                  q: "Do my dining guests need to download any application?",
                  a: "No! Guests simply open their iPhone or Android camera to scan the QR code. The digital menu opens directly in their default browser (Safari, Chrome, etc.) with 0 app downloads.",
                },
                {
                  q: "Does DINOVA take any commission on food orders or payments?",
                  a: "Zero commission. DINOVA operates on a flat subscription model. 100% of your bill payments land straight into your restaurant's bank account or UPI ID.",
                },
                {
                  q: "Can I use my existing thermal receipt printer?",
                  a: "Yes. DINOVA supports 80mm and 58mm thermal printers connected via USB, Bluetooth, or local WiFi network, as well as standard desktop A4 printers for QR cards.",
                },
                {
                  q: "How does table turnover and multi-round ordering work?",
                  a: "Guests can order starters in round 1, then mains and desserts in round 2. DINOVA automatically consolidates all rounds into a single master bill with accurate tax calculations.",
                },
                {
                  q: "Is there a long-term contract or setup fee?",
                  a: "No contract and no setup fee. You get a 14-day full free trial without entering a credit card, and you can cancel anytime with 1 click.",
                },
              ].map((item, idx) => (
                <div key={idx} className="rounded-2xl border border-border/60 bg-muted/30 overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full p-4 text-left font-bold text-sm flex items-center justify-between gap-4 hover:bg-muted/50 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`size-4 text-primary transition-transform duration-200 ${openFaq === idx ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === idx && (
                    <div className="px-4 pb-4 text-xs sm:text-sm text-muted-foreground leading-relaxed animate-in fade-in duration-150">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* ========================================================================= */}
        {/* BOTTOM CONVERSION HERO BANNER */}
        {/* ========================================================================= */}
        <section className="relative rounded-3xl overflow-hidden border border-border/80 bg-card p-6 sm:p-10 md:p-14 text-center space-y-6 shadow-sm">
          <div className="relative space-y-3 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3.5 py-1 text-xs font-medium text-foreground">
              <Store className="size-3.5 text-primary" />
              <span>Start Your 14-Day Free Trial</span>
            </div>

            <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif tracking-tight text-foreground leading-tight">
              Ready to modernize your restaurant&apos;s dining floor?
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Launch your digital menu today with zero upfront hardware costs, 0% commission, and a 14-day free trial.
            </p>
          </div>

          <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
            <Link
              href="/admin/signup"
              className="w-full sm:w-auto inline-flex h-12 sm:h-13 items-center justify-center gap-2.5 rounded-xl bg-primary hover:bg-primary/90 px-6 sm:px-9 text-sm sm:text-base font-semibold text-primary-foreground shadow-sm hover:shadow active:scale-[0.98] transition-all"
            >
              <UserPlus className="size-4 sm:size-5" />
              <span>Create Your Free Account</span>
              <ArrowRight className="size-4 sm:size-5" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex h-12 sm:h-13 items-center justify-center gap-2.5 rounded-xl border border-border bg-background hover:bg-muted px-6 sm:px-8 text-sm sm:text-base font-medium text-foreground shadow-xs active:scale-[0.98] transition-all"
            >
              <LogIn className="size-4 sm:size-5 text-primary" />
              <span>Sign In to Dashboard</span>
            </Link>
          </div>

          <p className="relative text-xs text-muted-foreground pt-1">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline font-semibold underline-offset-4 transition-colors">
              Sign In here →
            </Link>
          </p>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Logo className="w-5 h-5 opacity-60" />
            <span>© {new Date().getFullYear()} DINOVA. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms
            </Link>
            <Link href="/login" className="hover:text-primary transition-colors">
              Sign In
            </Link>
            <Link href="/admin/signup" className="hover:text-primary transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
