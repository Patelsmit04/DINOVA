"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Loader2, Receipt, Clock, X, CheckCircle2, AlertCircle, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface ActiveBill {
  id: string;
  token: string;
  tableNumber: string;
  grandTotal: number;
  itemCount: number;
  createdAt: string;
  paymentStatus?: string;
  paymentMethod?: string;
  orders: any[];
}

interface LiveTablesData {
  numberOfTables: number;
  configuredNumberOfTables?: number;
  extraTables?: string[];
  activeBills: ActiveBill[];
  timestamp?: number;
}

export default function LiveTablesPage() {
  const [data, setData] = useState<LiveTablesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<ActiveBill | null>(null);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const selectedBillRef = useRef<ActiveBill | null>(selectedBill);
  useEffect(() => {
    selectedBillRef.current = selectedBill;
  }, [selectedBill]);

  function formatTimeAgo(dateString: string) {
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins} min`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hr`;
    return `${Math.floor(diffHours / 24)} days`;
  }

  const fetchLiveTables = useCallback(async (silent = false) => {
    try {
      const res = await fetch(`/api/admin/live-tables?_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Pragma": "no-cache",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setData(json);

      // Update selected bill if open
      const currentSelected = selectedBillRef.current;
      if (currentSelected) {
        const updated = json.activeBills?.find((b: ActiveBill) => b.id === currentSelected.id);
        if (updated) {
          setSelectedBill(updated);
        } else {
          // Bill was likely paid elsewhere or deleted
          setSelectedBill(null);
        }
      }
    } catch (err) {
      if (!silent) console.error("Live tables fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Polling fallback + tab visibility / focus refresh
  useEffect(() => {
    fetchLiveTables();

    // 2.5s rapid background polling ensures real-time freshness regardless of network/SSE drops
    const interval = setInterval(() => fetchLiveTables(true), 2500);

    const handleFocus = () => fetchLiveTables(true);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") fetchLiveTables(true);
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchLiveTables]);

  // Real-time SSE Stream listener for immediate table status/payment claim updates
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isCleanedUp = false;

    function connectSSE() {
      if (isCleanedUp) return;
      if (eventSource) {
        try {
          eventSource.close();
        } catch {}
      }

      eventSource = new EventSource("/api/orders/stream");

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          // Refresh instantly for order creations, status updates, or payment intents
          if (
            payload.type === "payment-intent-updated" ||
            payload.type === "order-created" ||
            payload.type === "order-status-updated"
          ) {
            fetchLiveTables(true);
          }
        } catch {
          // General message fallback: refresh
          fetchLiveTables(true);
        }
      };

      eventSource.onerror = () => {
        try {
          eventSource?.close();
        } catch {}
        if (!isCleanedUp && !reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connectSSE();
          }, 2000);
        }
      };
    }

    connectSSE();

    return () => {
      isCleanedUp = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (eventSource) {
        try {
          eventSource.close();
        } catch {}
      }
    };
  }, [fetchLiveTables]);

  async function handleMarkPaid() {
    if (!selectedBill) return;
    setIsMarkingPaid(true);
    try {
      const res = await fetch(`/api/orders/${selectedBill.orders[0]?.id}/bill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "PAID", paymentMethod: selectedBill.paymentMethod || "ONLINE" }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(`Payment approved! Table ${selectedBill.tableNumber} cleared.`);
      setSelectedBill(null);
      fetchLiveTables(); // instantly refresh
    } catch {
      toast.error("Failed to mark as paid");
    } finally {
      setIsMarkingPaid(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) return null;

  function normalizeTableNum(val: string | null | undefined): string {
    if (!val) return "";
    const digits = val.replace(/[^0-9]/g, "");
    return digits || val.trim().toLowerCase();
  }

  const numericCount = Math.max(data.numberOfTables || 0, 1);
  const numericTablesArray = Array.from({ length: numericCount }, (_, i) => String(i + 1));
  const extraTablesArray = (data.extraTables || []).filter(
    (t) => !numericTablesArray.some((n) => normalizeTableNum(n) === normalizeTableNum(t))
  );
  const tablesArray = [...numericTablesArray, ...extraTablesArray];

  return (
    <div className="space-y-6 relative pb-20 lg:pb-0 min-h-[90vh]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Live Tables</h1>
          <p className="text-muted-foreground text-sm">Real-time floor tracking. Yellow indicates a customer payment to verify.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Live Sync
          </span>
          <button
            onClick={() => {
              setIsRefreshing(true);
              fetchLiveTables().finally(() => setIsRefreshing(false));
            }}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-card text-xs font-medium hover:bg-muted transition-colors disabled:opacity-50"
            title="Manual refresh"
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="bg-card border rounded-3xl p-4 sm:p-6 md:p-8 shadow-sm relative overflow-hidden">
        {/* Subtle background grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>

        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-6 md:gap-8 justify-items-center">
          {tablesArray.map((tableNum) => {
            const activeBill = data.activeBills.find((b) => 
              normalizeTableNum(b.tableNumber) === normalizeTableNum(tableNum)
            );
            const latestOrder = activeBill?.orders?.[0];
            const orderStatus = latestOrder?.status || "NEW";
            const isPendingVerification = activeBill?.paymentStatus === "PENDING_VERIFICATION";

            return (
              <button
                key={tableNum}
                onClick={() => activeBill && setSelectedBill(activeBill)}
                disabled={!activeBill}
                className={`group relative flex flex-col items-center justify-center w-full aspect-square max-w-32 rounded-2xl transition-all duration-500 ease-out border shadow-sm ${
                  isPendingVerification
                    ? "bg-amber-500/10 border-amber-500/80 shadow-amber-500/20 hover:border-amber-400 cursor-pointer scale-105 animate-pulse"
                    : activeBill
                    ? "bg-background border-emerald-500/50 shadow-emerald-500/10 hover:border-emerald-400 hover:shadow-emerald-400/20 cursor-pointer scale-100"
                    : "bg-muted/50 border-border cursor-default scale-95 opacity-70"
                }`}
              >
                {/* Glow effect */}
                {activeBill && (
                  <div className={`absolute inset-0 rounded-2xl blur-xl opacity-50 group-hover:opacity-80 transition-opacity ${
                    isPendingVerification ? "bg-amber-500/30" : "bg-emerald-500/10"
                  }`}></div>
                )}
                
                {/* Table Number Badge */}
                <div className={`text-xl font-bold font-mono z-10 ${
                  isPendingVerification
                    ? "text-amber-600 dark:text-amber-400"
                    : activeBill
                    ? "text-emerald-500 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}>
                  {tableNum}
                </div>

                {/* Table details */}
                {activeBill ? (
                  <div className="mt-2 text-center z-10 flex flex-col items-center gap-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                      isPendingVerification
                        ? "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30 font-bold"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    }`}>
                      ₹{activeBill.grandTotal.toFixed(2)}
                    </span>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md mt-0.5 ${
                      isPendingVerification
                        ? "bg-amber-500 text-white animate-bounce"
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {isPendingVerification ? "VERIFY UPI" : orderStatus}
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 text-center z-10">
                    <span className="text-xs text-muted-foreground/60 uppercase font-medium tracking-wider">Empty</span>
                  </div>
                )}

                {/* Pulsing indicator */}
                {activeBill && (
                  <div className={`absolute -top-1.5 -right-1.5 size-3 rounded-full ${
                    isPendingVerification ? "bg-amber-500 animate-ping" : "bg-emerald-500 animate-pulse"
                  }`}></div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Side Panel for Selected Table details */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" 
            onClick={() => setSelectedBill(null)}
          ></div>
          
          {/* Panel */}
          <div className="relative w-full max-w-md bg-card border-l h-full shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300">
            <div className="flex items-center justify-between p-4 border-b bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-lg">
                  {selectedBill.tableNumber}
                </div>
                <div>
                  <h3 className="font-semibold leading-none">Table {selectedBill.tableNumber}</h3>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Clock className="size-3" />
                    Seated {formatTimeAgo(selectedBill.createdAt)} ago
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedBill(null)}
                className="size-8 inline-flex items-center justify-center rounded-full hover:bg-muted transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Payment Claim Banner */}
              {selectedBill.paymentStatus === "PENDING_VERIFICATION" && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-sm">
                    <AlertCircle className="size-4 text-amber-600" />
                    Customer Claimed Payment
                  </div>
                  <p className="text-xs text-amber-700/90 dark:text-amber-400/90 leading-relaxed">
                    Customer at Table <span className="font-bold">{selectedBill.tableNumber}</span> tapped <span className="font-semibold">&quot;I&apos;ve Paid ₹{selectedBill.grandTotal.toFixed(2)}&quot;</span> via {selectedBill.paymentMethod || "UPI"}. Please check your UPI soundbox / account and click Approve.
                  </p>
                </div>
              )}

              {selectedBill.orders.map((order) => {
                const items = JSON.parse(order.items || "[]");
                return (
                  <div key={order.id} className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                      <Receipt className="size-4" />
                      Order #{order.orderNumber}
                    </div>
                    <div className="bg-muted/50 rounded-xl p-3 border space-y-2">
                      {items.map((item: any, i: number) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <span className="font-medium text-muted-foreground">{item.quantity}x</span>
                            {item.name}
                          </span>
                          <span className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t bg-card space-y-4">
              <div className="flex justify-between items-center text-lg font-bold">
                <span>Total Due</span>
                <span className="text-emerald-500">₹{selectedBill.grandTotal.toFixed(2)}</span>
              </div>
              
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Link
                    href={`/bill/${selectedBill.token}`}
                    target="_blank"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-xl border bg-background font-semibold hover:bg-muted transition-colors text-xs"
                  >
                    <Receipt className="size-3.5" />
                    View Bill
                  </Link>
                  <button
                    onClick={() => window.open(`/bill/${selectedBill.token}/print`, "_blank")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-xl border bg-background font-semibold hover:bg-muted transition-colors text-xs text-foreground"
                    title="Print 80mm/58mm Receipt"
                  >
                    <Printer className="size-3.5" />
                    Print Receipt
                  </button>
                </div>
                
                <button
                  onClick={handleMarkPaid}
                  disabled={isMarkingPaid}
                  className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.99] transition-all disabled:opacity-50"
                >
                  {isMarkingPaid ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>{selectedBill.paymentStatus === "PENDING_VERIFICATION" ? "Approve & Mark Paid" : "Mark as Paid"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
