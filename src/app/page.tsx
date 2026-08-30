import Link from "next/link";
import { Logo } from "@/components/logo";
import { ArrowRight, UtensilsCrossed, Smartphone, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-6 lg:px-8 py-4 flex items-center justify-between border-b bg-background/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Logo className="w-10 h-10" />
          <span className="font-serif tracking-widest text-lg">DINOVA</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
          >
            Sign In
          </Link>
          <Link
            href="/welcome"
            className="inline-flex h-9 items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20 lg:py-32">
        <div className="max-w-[800px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse mr-2"></span>
            The Future of Restaurant Ordering
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
            Take orders directly on <span className="text-emerald-500">WhatsApp</span>
          </h1>
          
          <p className="mx-auto max-w-[600px] text-lg sm:text-xl text-muted-foreground">
            Create a beautiful digital menu in 60 seconds. Let your customers scan, browse, and order instantly from their phones without any app downloads.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/welcome"
              className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-medium text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-105"
            >
              Launch Your Menu <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 w-full sm:w-auto items-center justify-center rounded-full border bg-background px-8 text-base font-medium transition-colors hover:bg-muted"
            >
              Admin Dashboard
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-8 max-w-[900px] mt-24 text-left">
          <div className="space-y-3 p-6 rounded-3xl bg-muted/50 border">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <Smartphone className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Mobile First</h3>
            <p className="text-muted-foreground text-sm">Your digital menu looks and feels like a native app on every customer's phone.</p>
          </div>
          
          <div className="space-y-3 p-6 rounded-3xl bg-muted/50 border">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <Zap className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Lightning Fast</h3>
            <p className="text-muted-foreground text-sm">Customers scan a QR code and order instantly. No signup required.</p>
          </div>

          <div className="space-y-3 p-6 rounded-3xl bg-muted/50 border">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <UtensilsCrossed className="size-6" />
            </div>
            <h3 className="font-bold text-lg">Easy Management</h3>
            <p className="text-muted-foreground text-sm">Update prices, toggle availability, and manage orders from any device.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
