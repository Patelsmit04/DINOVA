"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mail, KeyRound, Lock, Sparkles, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"request" | "verify">("request");
  const [email, setEmail] = useState("");

  async function handleRequestOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to request OTP");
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

  async function handleVerifyAndReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const otp = formData.get("otp") as string;
    const newPassword = formData.get("newPassword") as string;

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to reset password");
        return;
      }

      toast.success("Password reset successfully! You can now log in.");
      window.location.href = "/login";
    } catch {
      toast.error("Something went wrong");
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
            <p className="text-xs font-semibold text-primary uppercase tracking-widest flex items-center justify-center gap-1">
              <Sparkles className="size-3" /> Account Recovery
            </p>
          </div>
        </div>

        {/* Form Card */}
        <div className="rounded-[32px] border border-border/60 bg-card/90 backdrop-blur-xl shadow-xl p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              {step === "request" ? "Forgot password?" : "Reset your password"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {step === "request"
                ? "Enter your account email to receive a 6-digit verification OTP code."
                : `Enter the 6-digit OTP code sent to ${email} and your new password.`}
            </p>
          </div>

          {step === "request" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Registered Email <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-sm hover:shadow hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                <span>Send Reset OTP</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndReset} className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="otp" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    6-Digit OTP Code <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <input
                      id="otp"
                      name="otp"
                      type="text"
                      maxLength={6}
                      required
                      placeholder="123456"
                      className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm font-mono tracking-widest outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newPassword" className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    New Password <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      minLength={6}
                      required
                      placeholder="••••••••"
                      className="h-11 w-full rounded-2xl border border-input bg-background/50 pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-sm hover:shadow hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="size-4 animate-spin" /> : null}
                  <span>Reset & Update Password</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep("request")}
                  className="w-full py-2 text-xs font-medium text-muted-foreground hover:text-foreground text-center transition-colors"
                >
                  Change Email Address
                </button>
              </div>
            </form>
          )}

          {/* Footer Navigation */}
          <div className="pt-2 text-center border-t border-border/60">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
