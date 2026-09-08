"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Mail, ShieldCheck, Loader2, RefreshCw, X, CheckCircle2 } from "lucide-react";

interface EmailOtpModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
  shopName?: string;
  onVerified: (email: string) => void;
}

export function EmailOtpModal({
  isOpen,
  onClose,
  initialEmail = "",
  shopName = "DINOVA",
  onVerified,
}: EmailOtpModalProps) {
  const [step, setStep] = useState<"EMAIL" | "OTP">("EMAIL");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === "OTP" && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  if (!isOpen) return null;

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, shopName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      toast.success(`Verification code sent to ${email}`);
      setStep("OTP");
      setTimer(60);
      setCanResend(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setSending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!otp || otp.length < 4) {
      toast.error("Please enter the verification code");
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP code");

      toast.success("Email verified successfully!");
      onVerified(email);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-border/60 text-card-foreground rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-border/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">Verify Customer Email</h3>
              <p className="text-xs text-muted-foreground">{shopName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close OTP verification modal"
            className="size-9 rounded-xl bg-muted hover:bg-muted/80 text-muted-foreground flex items-center justify-center transition-colors border border-border/40"
          >
            <X className="size-4" />
          </button>
        </div>

        {step === "EMAIL" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              We will send a 6-digit one-time verification code to your email address to confirm your identity and order details.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@example.com"
                  required
                  className="w-full h-11 pl-10 pr-4 rounded-2xl border border-input bg-background/50 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 transition-all dark:bg-input/20"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-2xl border border-input text-xs font-semibold hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending || !email}
                className="flex-1 h-11 rounded-2xl bg-primary text-primary-foreground font-bold text-xs shadow-sm hover:shadow hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {sending ? <Loader2 className="size-4 animate-spin" /> : "Send OTP Code"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 flex items-center justify-between text-xs">
              <div className="min-w-0">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold block">Code Sent To</span>
                <span className="font-bold text-foreground truncate block">{email}</span>
              </div>
              <button
                type="button"
                onClick={() => setStep("EMAIL")}
                className="text-xs text-primary font-semibold hover:underline shrink-0 p-1 min-h-[36px] flex items-center"
              >
                Change
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Enter 6-Digit Code</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                required
                autoFocus
                className="w-full h-12 text-center font-mono text-2xl tracking-[0.4em] font-black rounded-2xl border border-input bg-background/50 outline-none focus-visible:border-ring focus-visible:ring-2 transition-all dark:bg-input/20"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
              <span>{canResend ? "Didn't receive code?" : `Resend code in ${timer}s`}</span>
              {canResend && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sending}
                  className="font-bold text-primary hover:underline flex items-center gap-1 min-h-[36px]"
                >
                  {sending ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
                  Resend OTP
                </button>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep("EMAIL")}
                className="flex-1 h-11 rounded-2xl border border-input text-xs font-semibold hover:bg-muted transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={verifying || otp.length < 4}
                className="flex-1 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {verifying ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                Verify & Continue
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
