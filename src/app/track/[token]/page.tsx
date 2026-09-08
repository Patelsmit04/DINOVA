"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { use } from "react";
import {
  Loader2,
  CheckCircle2,
  Clock,
  Package,
  Flame,
  ChefHat,
  XCircle,
  Radio,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";

const STEPS = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"] as const;

const STEP_DETAILS: Record<string, { label: string; description: string; icon: React.ElementType; color: string }> = {
  PENDING: {
    label: "Order Received",
    description: "Sent to the kitchen, waiting for confirmation.",
    icon: Clock,
    color: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  },
  ACCEPTED: {
    label: "Order Accepted",
    description: "The kitchen has accepted your order.",
    icon: Package,
    color: "text-blue-500 bg-blue-500/10 border-blue-500/20",
  },
  PREPARING: {
    label: "Preparing Food",
    description: "Our chefs are cooking your delicious meal now.",
    icon: Flame,
    color: "text-orange-500 bg-orange-500/10 border-orange-500/20",
  },
  READY: {
    label: "Ready for Serving",
    description: "Your dishes are plated and being served.",
    icon: CheckCircle2,
    color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  },
  SERVED: {
    label: "Served at Table",
    description: "Enjoy your meal! Let staff know if you need anything.",
    icon: ChefHat,
    color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
  },
  COMPLETED: {
    label: "Completed & Settled",
    description: "Thank you for dining with us! Have a wonderful day.",
    icon: CheckCircle2,
    color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
  },
  CANCELLED: {
    label: "Order Cancelled",
    description: "This order was cancelled by the restaurant.",
    icon: XCircle,
    color: "text-rose-500 bg-rose-500/10 border-rose-500/20",
  },
};

interface TrackOrder {
  orderNumber: number;
  status: string;
  trackingToken: string;
  tableNumber: string | null;
  grandTotal: number;
  createdAt: string;
  shop: {
    businessName: string;
    logoUrl: string | null;
  };
  bill: {
    token: string;
    paymentStatus: string;
    paymentMethod: string | null;
  } | null;
  statusEvents: Array<{
    status: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export default function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [order, setOrder] = useState<TrackOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const prevStatusRef = useRef<string | null>(null);

  // Play a gentle notification sound on status advancement
  function playStatusSound() {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") {
        void audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.12); // A5
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch {
      // Audio is best effort
    }
  }

  const [retryAttempt, setRetryAttempt] = useState(0);

  useEffect(() => {
    let isMounted = true;
    let retryCount = 0;

    async function loadOrder(isPolling = false) {
      try {
        const res = await fetch(`/api/track/${encodeURIComponent(token)}?_t=${Date.now()}`, {
          cache: "no-store",
          headers: {
            "Pragma": "no-cache",
            "Cache-Control": "no-cache, no-store, must-revalidate",
          },
        });
        if (!res.ok) {
          if (!isPolling && retryCount < 4) {
            retryCount++;
            setRetryAttempt(retryCount);
            setTimeout(() => {
              if (isMounted) loadOrder(false);
            }, 1200 * retryCount);
            return;
          }
          if (isMounted && !isPolling) setLoading(false);
          return;
        }
        const data: TrackOrder = await res.json();
        if (!isMounted) return;

        // Check if status changed
        if (prevStatusRef.current && prevStatusRef.current !== data.status) {
          playStatusSound();
          const stepLabel = STEP_DETAILS[data.status]?.label || data.status;
          toast.success(`🔔 Order updated to "${stepLabel}"!`, { duration: 3000 });
        }
        prevStatusRef.current = data.status;

        setOrder(data);
        setLastUpdated(new Date());
      } catch {
        // network retry on next poll
      } finally {
        if (isMounted && !isPolling) setLoading(false);
      }
    }

    // Initial fetch
    loadOrder(false);

    // 3.5s Live auto-polling keeps trying even if initial request raced database commit
    const interval = setInterval(() => {
      loadOrder(true);
    }, 3500);

    // Refresh immediately when returning to tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadOrder(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [token]);

  const currentStepIndex = useMemo(() => {
    if (!order) return 0;
    const idx = STEPS.indexOf(order.status as typeof STEPS[number]);
    return idx >= 0 ? idx : 0;
  }, [order]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 animate-spin text-primary mx-auto" />
          <p className="text-xs text-muted-foreground font-medium">
            {retryAttempt > 0 ? `Locating your live order... (Attempt ${retryAttempt}/4)` : "Connecting to live tracking..."}
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-muted/20 text-center">
        <div className="max-w-sm rounded-3xl border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="size-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <XCircle className="size-6" />
          </div>
          <div>
            <h2 className="font-bold text-base text-foreground">Order Not Found</h2>
            <p className="text-xs text-muted-foreground mt-1">
              We couldn&apos;t locate this order yet. If it was placed just a moment ago, please tap Retry.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => {
                setLoading(true);
                window.location.reload();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-sm active:scale-95"
            >
              <Radio className="size-4 animate-pulse" />
              <span>Retry Tracking</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentConfig = STEP_DETAILS[order.status] || STEP_DETAILS.PENDING;
  const CurrentIcon = currentConfig.icon;

  return (
    <div className="min-h-screen bg-muted/20 py-4 sm:py-6 md:py-8 px-3 sm:px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] overflow-x-hidden">
      <div className="mx-auto max-w-lg rounded-3xl border bg-card p-3.5 sm:p-4 md:p-6 space-y-5 sm:space-y-6 shadow-sm">
        
        {/* Restaurant Header */}
        <div className="flex items-center justify-between border-b pb-3 sm:pb-4 gap-2 flex-wrap gap-y-2">
          <div className="flex items-center gap-3 min-w-0">
            {order.shop.logoUrl ? (
              <img
                src={order.shop.logoUrl}
                alt={order.shop.businessName}
                className="size-11 rounded-2xl object-cover border shrink-0"
              />
            ) : (
              <div className="size-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-base shrink-0">
                {order.shop.businessName.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-bold text-base text-foreground truncate">{order.shop.businessName}</h1>
              <p className="text-xs text-muted-foreground truncate">
                Order #{order.orderNumber} {order.tableNumber ? `· Table ${order.tableNumber}` : ""}
              </p>
            </div>
          </div>

          {/* Live Status Pulse */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
            <span className="relative flex size-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
            </span>
            <span>Live</span>
          </div>
        </div>

        {/* Current Primary Status Card */}
        <div className={`rounded-2xl border p-4 space-y-2 text-center transition-all ${currentConfig.color}`}>
          <div className="flex items-center justify-center gap-2">
            <CurrentIcon className="size-6" />
            <h2 className="text-lg font-bold">{currentConfig.label}</h2>
          </div>
          <p className="text-xs opacity-90">{currentConfig.description}</p>
        </div>

        {/* Step Progression Timeline */}
        {order.status !== "CANCELLED" && (
          <div className="space-y-3 pt-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Progress Timeline</p>
            <div className="space-y-2.5">
              {STEPS.map((step, index) => {
                const isPassed = index < currentStepIndex;
                const isCurrent = index === currentStepIndex;
                const config = STEP_DETAILS[step];
                const Icon = config.icon;

                return (
                  <div
                    key={step}
                    className={`flex items-center gap-2.5 sm:gap-3.5 p-2.5 sm:p-3 rounded-2xl border transition-all min-h-[48px] ${
                      isCurrent
                        ? "bg-primary/5 border-primary/30 font-semibold text-foreground shadow-xs"
                        : isPassed
                        ? "bg-muted/40 border-border text-muted-foreground"
                        : "opacity-40 border-transparent text-muted-foreground"
                    }`}
                  >
                    <div
                      className={`size-8 rounded-xl flex items-center justify-center text-xs shrink-0 ${
                        isCurrent
                          ? "bg-primary text-primary-foreground font-bold shadow-sm"
                          : isPassed
                          ? "bg-emerald-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="size-4.5" /> : <Icon className="size-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{config.label}</p>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] uppercase font-bold text-primary px-2.5 py-1 rounded-lg bg-primary/10 shrink-0">
                        Current
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Status Audit Events Timeline */}
        {order.statusEvents.length > 0 && (
          <div className="rounded-2xl border bg-muted/20 p-4 space-y-2 text-xs">
            <p className="font-bold text-foreground">Recent Activity</p>
            <div className="space-y-1.5 divide-y divide-border/60">
              {order.statusEvents.map((event, idx) => (
                <div key={idx} className="flex items-center justify-between pt-1.5 first:pt-0 gap-2">
                  <span className="font-medium text-foreground truncate">
                    {STEP_DETAILS[event.status]?.label || event.status}
                    {event.reason ? ` (${event.reason})` : ""}
                  </span>
                  <span className="text-muted-foreground text-[11px] font-mono shrink-0">
                    {new Date(event.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bill & Payment Section */}
        {order.bill && (
          <div className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card text-xs">
            <div className="space-y-0.5">
              <p className="text-muted-foreground">Payment Status</p>
              <div className="flex items-center gap-1.5 font-bold text-sm">
                <span
                  className={`size-2.5 rounded-full ${
                    order.bill.paymentStatus === "PAID"
                      ? "bg-emerald-500"
                      : order.bill.paymentStatus === "PENDING_VERIFICATION"
                      ? "bg-amber-500 animate-pulse"
                      : "bg-rose-500"
                  }`}
                />
                <span>{order.bill.paymentStatus}</span>
              </div>
            </div>
            <a
              href={`/bill/${order.bill.token}`}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-sm hover:bg-primary/90 active:scale-95 transition-all min-h-[44px]"
            >
              <ReceiptText className="size-4" />
              <span>View & Pay Bill</span>
            </a>
          </div>
        )}

        {/* Live sync footer */}
        <div className="text-center pt-2 border-t text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
          <Radio className="size-3 text-emerald-500 animate-pulse" />
          <span>Auto-syncing live · Updated {lastUpdated.toLocaleTimeString("en-IN")}</span>
        </div>

      </div>
    </div>
  );
}
