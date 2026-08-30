"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Mail, Lock, ArrowRight, Sparkles, Loader2 } from "lucide-react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });

      let data: any = null;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        console.error("Non-JSON login response:", text);
      }

      if (!res.ok) {
        toast.error(data?.error || text || `Login failed (${res.status})`);
        return;
      }

      toast.success("Welcome back!");
      // Use full reload to ensure cookie is applied
      window.location.replace("/admin");
    } catch (err: any) {
      toast.error(err?.message || "Connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-background via-muted/20 to-background px-4 py-12 overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(24rem,90vw)] h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[min(20rem,80vw)] h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md space-y-6">
        {/* Logo & Branding Header */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="p-3 rounded-3xl bg-card border shadow-md relative group">
            <Logo className="w-16 h-16 transition-transform duration-300 group-hover:scale-105" />
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-[0.2em] font-serif text-foreground">DINOVA</h1>
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-[32px] border border-border/60 bg-card/90 backdrop-blur-xl shadow-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-xl font-bold tracking-tight text-foreground">Welcome back</h2>
            <p className="text-sm text-muted-foreground">Sign in to manage your shop, products & live orders.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-4">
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
                    autoComplete="username"
                    placeholder="you@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Password <span className="text-destructive">*</span>
                  </label>
                  <Link
                    href="/login/forgot-password"
                    className="text-xs font-medium text-primary hover:underline hover:text-primary/80 transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-2xl bg-gradient-to-r from-primary via-primary to-purple-600 text-primary-foreground font-semibold text-sm shadow-sm hover:shadow hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-border/40 text-center">
            <p className="text-sm text-muted-foreground">
              New here?{" "}
              <Link
                href="/admin/signup"
                className="font-semibold text-primary hover:text-primary/80 underline underline-offset-4 transition-colors"
              >
                Set up your shop
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
