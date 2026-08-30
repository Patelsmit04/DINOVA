import Link from "next/link";
import { Logo } from "@/components/logo";
import {
  ArrowRight,
  UtensilsCrossed,
  Smartphone,
  Zap,
  Sparkles,
  ShieldCheck,
  CreditCard,
  QrCode,
  LogIn,
  UserPlus,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans relative overflow-hidden">
      {/* Ambient floating background glows */}
      <div className="fixed top-[-10%] left-[20%] w-[40rem] h-[40rem] bg-primary/8 rounded-full blur-[120px] pointer-events-none animate-float-glow" />
      <div className="fixed top-[30%] right-[-5%] w-[35rem] h-[35rem] bg-purple-500/8 rounded-full blur-[130px] pointer-events-none animate-float-glow-slow" />
      <div className="fixed bottom-[-5%] left-[40%] w-[30rem] h-[30rem] bg-emerald-500/8 rounded-full blur-[110px] pointer-events-none animate-float-glow-delayed" />

      {/* ===== HEADER ===== */}
      <header className="px-6 lg:px-10 py-4 flex items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <div className="p-1 rounded-xl bg-card border border-border/60 shadow-sm">
            <Logo className="w-9 h-9" />
          </div>
          <span className="font-serif tracking-widest text-lg font-bold">DINOVA</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm px-4 text-sm font-semibold text-foreground hover:bg-muted hover:border-primary/40 transition-all"
          >
            <LogIn className="size-3.5" />
            <span>Sign In</span>
          </Link>
          <Link
            href="/admin/signup"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary via-primary to-purple-600 px-4 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <UserPlus className="size-3.5" />
            <span>Sign Up Free</span>
          </Link>
        </div>
      </header>

      {/* ===== HERO SECTION ===== */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-16 lg:py-24">
        <div className="max-w-[850px] space-y-8 animate-fade-in-up">
          {/* Badge */}
          <div className="inline-flex items-center rounded-full border border-primary/30 bg-gradient-to-r from-primary/10 via-purple-500/8 to-primary/10 px-4 py-1.5 text-sm font-semibold backdrop-blur-sm">
            <Sparkles className="size-4 text-amber-500 animate-pulse mr-2" />
            <span className="text-primary">The Future of Restaurant Ordering</span>
          </div>

          {/* Headline with animated gradient */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]">
            Take orders directly on{" "}
            <span className="animate-gradient-text bg-gradient-to-r from-emerald-500 via-primary to-purple-500">
              WhatsApp
            </span>
          </h1>

          {/* Subheadline */}
          <p className="mx-auto max-w-[620px] text-lg sm:text-xl text-muted-foreground leading-relaxed">
            Create a stunning digital menu in 60 seconds. Customers scan, browse, and order
            instantly from their phones — zero app downloads required.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/admin/signup"
              className="inline-flex h-13 w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-primary via-primary to-purple-600 px-9 text-base font-bold text-primary-foreground shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/35 hover:scale-[1.03] active:scale-[0.98] transition-all"
            >
              <UserPlus className="size-5" />
              Create Free Account
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-13 w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/70 backdrop-blur-sm px-8 text-base font-semibold transition-all hover:bg-muted hover:border-primary/40 shadow-sm"
            >
              <LogIn className="size-4 text-primary" />
              Sign In to Dashboard
            </Link>
          </div>

          {/* Already have account sub-link */}
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary font-semibold hover:underline underline-offset-4">
              Sign In →
            </Link>
          </p>

          {/* Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 pt-2 animate-fade-in-up-delay-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <ShieldCheck className="size-4 text-emerald-500" /> 14-Day Free Trial
            </span>
            <span className="hidden sm:inline text-border">•</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <CreditCard className="size-4 text-purple-500" /> No Credit Card Required
            </span>
            <span className="hidden sm:inline text-border">•</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Zap className="size-4 text-amber-500" /> 0% Commission
            </span>
          </div>
        </div>

        {/* ===== FEATURE CARDS ===== */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-[1000px] mt-20 text-left animate-fade-in-up-delay-2">
          <div className="hover-lift space-y-3 p-6 rounded-3xl bg-card/60 backdrop-blur-sm border border-border/60 shadow-sm">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-primary/20 to-purple-500/10 flex items-center justify-center text-primary shadow-inner">
              <Smartphone className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Mobile First</h3>
            <p className="text-muted-foreground text-sm">
              Your digital menu looks and feels like a native app on every customer&apos;s phone.
            </p>
          </div>

          <div className="hover-lift space-y-3 p-6 rounded-3xl bg-card/60 backdrop-blur-sm border border-border/60 shadow-sm">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-inner">
              <Zap className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Lightning Fast</h3>
            <p className="text-muted-foreground text-sm">
              Customers scan a QR code and order instantly. No signup required.
            </p>
          </div>

          <div className="hover-lift space-y-3 p-6 rounded-3xl bg-card/60 backdrop-blur-sm border border-border/60 shadow-sm">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-inner">
              <UtensilsCrossed className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Easy Management</h3>
            <p className="text-muted-foreground text-sm">
              Update prices, toggle availability, and manage orders from any device.
            </p>
          </div>

          <div className="hover-lift space-y-3 p-6 rounded-3xl bg-card/60 backdrop-blur-sm border border-border/60 shadow-sm">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-inner">
              <QrCode className="size-6" />
            </div>
            <h3 className="font-bold text-lg">AI Menu Import</h3>
            <p className="text-muted-foreground text-sm">
              Upload a photo of your menu and our AI extracts dishes, prices & categories automatically.
            </p>
          </div>
        </div>

        {/* ===== BOTTOM CTA BANNER ===== */}
        <section className="w-full max-w-[1000px] mt-24 animate-fade-in-up-delay-3">
          <div className="relative rounded-[28px] overflow-hidden">
            {/* Animated gradient border */}
            <div className="absolute inset-0 animated-gradient-border rounded-[28px]" />
            <div className="relative m-[2px] rounded-[26px] bg-gradient-to-r from-primary/8 via-purple-600/8 to-primary/8 backdrop-blur-xl p-8 sm:p-12 text-center space-y-6">
              {/* Decorative glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-60 h-40 bg-primary/15 rounded-full blur-3xl pointer-events-none" />

              <div className="relative space-y-3">
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                  Ready to Upgrade Your Restaurant?
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
                  Launch your digital menu today with zero upfront costs and a 14-day free trial.
                </p>
              </div>

              <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/admin/signup"
                  className="w-full sm:w-auto inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary via-primary to-purple-600 px-8 text-sm font-bold text-primary-foreground shadow-xl shadow-primary/25 hover:scale-[1.03] transition-all"
                >
                  <UserPlus className="size-4" />
                  Create Your Free Account
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/80 backdrop-blur-sm px-7 text-sm font-semibold hover:bg-muted hover:border-primary/40 transition-all"
                >
                  <LogIn className="size-4 text-primary" />
                  Sign In to Dashboard
                </Link>
              </div>

              <p className="relative text-xs text-muted-foreground">
                Already a member?{" "}
                <Link href="/login" className="text-primary font-semibold hover:underline underline-offset-4">
                  Sign In here →
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-border/50 py-8 px-6">
        <div className="max-w-[1000px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Logo className="w-5 h-5 opacity-60" />
            <span>© {new Date().getFullYear()} DINOVA. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-muted-foreground">
            <Link href="/welcome" className="hover:text-foreground transition-colors">
              Features
            </Link>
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
