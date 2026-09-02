"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Loader2,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Package,
  Flame,
  Bell,
  ChefHat,
  Link2,
  ReceiptText,
  Printer,
  PlusCircle,
  Check,
} from "lucide-react";
import { ManualOrderModal } from "@/components/admin/manual-order-modal";

interface OrderStatusEvent {
  status: string;
  reason: string | null;
  createdAt: string;
}

interface Order {
  id: string;
  orderNumber: number;
  trackingToken: string;
  customerName: string | null;
  customerPhone: string | null;
  tableNumber: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  items: string;
  subtotal: number;
  taxBreakdown: string | null;
  grandTotal: number;
  status: string;
  createdAt: string;
  statusEvents: OrderStatusEvent[];
  bill: {
    token: string;
    paymentStatus: string;
    paymentMethod: string | null;
  } | null;
}

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  PENDING: { label: "Pending", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", icon: Clock },
  ACCEPTED: { label: "Accepted", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20", icon: Package },
  PREPARING: { label: "Preparing", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20", icon: Flame },
  READY: { label: "Ready", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: CheckCircle2 },
  SERVED: { label: "Served", color: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20", icon: ChefHat },
  COMPLETED: { label: "Completed", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20", icon: CheckCircle2 },
  CANCELLED: { label: "Cancelled", color: "bg-rose-500/10 text-rose-600 border-rose-500/20", icon: XCircle },
};

const STATUS_FLOW: Record<string, string[]> = {
  PENDING: ["ACCEPTED", "PREPARING", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED", "COMPLETED", "CANCELLED"],
  SERVED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [kdsMode, setKdsMode] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [updatingOrderIds, setUpdatingOrderIds] = useState<Record<string, boolean>>({});

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(data);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    // Polling fallback: SSE events can be lost on serverless platforms (Vercel)
    // so we also poll every 10 seconds to guarantee freshness
    const pollInterval = setInterval(fetchOrders, 10000);
    return () => clearInterval(pollInterval);
  }, [fetchOrders]);

  useEffect(() => {
    const eventSource = new EventSource("/api/orders/stream");

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "order-created") {
          fetchOrders();
          void notifyNewOrder(payload.orderNumber);
        } else if (payload.type === "order-status-updated") {
          fetchOrders();
        } else if (payload.type === "payment-intent-updated") {
          fetchOrders();
          const location = payload.tableNumber ? `Table ${payload.tableNumber}` : "A direct order";
          toast.success(`💳 ${location} is ready to pay via ${payload.method}`, {
            duration: 4000,
            style: { border: '1px solid #10b981', padding: '12px', color: '#047857', fontWeight: 600 },
          });
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    return () => {
      eventSource.close();
    };
  }, [fetchOrders]);

  async function notifyNewOrder(orderNumber: number) {
    try {
      if (typeof window === "undefined") return;

      // 1. Play crystal-clear two-tone kitchen bell chime
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc1 = ctx.createOscillator();
          const gain1 = ctx.createGain();
          osc1.type = "sine";
          osc1.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
          gain1.gain.setValueAtTime(0.3, ctx.currentTime);
          gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
          osc1.connect(gain1);
          gain1.connect(ctx.destination);
          osc1.start(ctx.currentTime);
          osc1.stop(ctx.currentTime + 0.3);

          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(987.77, ctx.currentTime + 0.15); // B5
          gain2.gain.setValueAtTime(0.35, ctx.currentTime + 0.15);
          gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
          osc2.connect(gain2);
          gain2.connect(ctx.destination);
          osc2.start(ctx.currentTime + 0.15);
          osc2.stop(ctx.currentTime + 0.6);
        }
      } catch {
        // Fallback or muted browser policies
      }

      // 2. Desktop/OS level notification
      if ("Notification" in window) {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }
        if (Notification.permission === "granted") {
          new Notification(`🔔 New Order #${orderNumber}`, {
            body: "A new live order has been received on your KDS.",
          });
        }
      }
    } catch {
      // Notifications are best-effort only
    }
  }

  async function handleStatusUpdate(id: string, status: string) {
    if (updatingOrderIds[id]) return;
    setUpdatingOrderIds((prev) => ({ ...prev, [id]: true }));

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed to update order" }));
        toast.error(data.error || `Failed to move order to ${status}`);
        return;
      }
      toast.success(`Order moved to ${status.toLowerCase()}`);
      fetchOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update order");
    } finally {
      setUpdatingOrderIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  async function handlePaymentUpdate(orderId: string, paymentStatus: string, paymentMethod: string) {
    if (updatingOrderIds[orderId]) return;
    setUpdatingOrderIds((prev) => ({ ...prev, [orderId]: true }));

    try {
      const res = await fetch(`/api/orders/${orderId}/bill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus, paymentMethod }),
      });

      if (!res.ok) {
        toast.error("Failed to update payment status");
        return;
      }
      toast.success("Payment status updated");
      fetchOrders();
    } catch {
      toast.error("Failed to update payment status");
    } finally {
      setUpdatingOrderIds((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  }

  function parseItems(itemsStr: string): OrderItem[] {
    try {
      return JSON.parse(itemsStr);
    } catch {
      return [];
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const filteredOrders = orders.filter(
    (o) => filterStatus === "all" || o.status === filterStatus
  );

  const statusCounts = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Orders</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {orders.length} total orders · Real-time live synchronization
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <button
            onClick={() => setManualModalOpen(true)}
            className="inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl bg-emerald-600 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 hover:shadow hover:scale-[1.01] active:scale-[0.99] transition-all"
          >
            <PlusCircle className="size-4" />
            <span>Create Manual Order</span>
          </button>
          <button
            onClick={() => setKdsMode((v) => !v)}
            className={`inline-flex h-11 items-center gap-2 rounded-2xl border border-border/60 px-4 text-sm font-bold transition-all ${
              kdsMode
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-card hover:bg-muted text-foreground"
            }`}
          >
            <ChefHat className="size-4" />
            <span>{kdsMode ? "Exit KDS" : "KDS Mode"}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 p-1.5 bg-card/80 border border-border/60 rounded-3xl shadow-sm overflow-x-auto no-scrollbar">
        {["all", "PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"].map((status) => {
          const config = status === "all" ? null : STATUS_CONFIG[status];
          const count = status === "all" ? orders.length : (statusCounts[status] || 0);
          const isActive = filterStatus === status;

          return (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? config
                    ? `${config.color} border shadow-sm`
                    : "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              <span>{status === "all" ? "All" : config?.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? "bg-background/40" : "bg-muted text-muted-foreground font-mono"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders List / Grid */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-border/60 bg-card p-12 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <ClipboardList className="size-6" />
          </div>
          <h3 className="mt-4 font-bold text-lg text-foreground">No orders found</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
            {orders.length === 0
              ? "Orders will automatically appear here in real-time when placed."
              : "No orders match the selected filter criteria."}
          </p>
        </div>
      ) : (
        <div className={`space-y-3.5 ${kdsMode ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 space-y-0" : ""}`}>
          {filteredOrders.map((order) => {
            const config = STATUS_CONFIG[order.status];
            const StatusIcon = config.icon;
            const items = parseItems(order.items);
            const isExpanded = expandedId === order.id;
            const nextStatuses = STATUS_FLOW[order.status] || [];

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="w-full flex items-center gap-3 sm:gap-4 px-3.5 sm:px-5 py-3 sm:py-4 text-left hover:bg-muted/30 transition-colors"
                >
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-2xl border ${config.color}`}>
                    <StatusIcon className="size-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-bold font-mono text-foreground">#{order.orderNumber}</span>
                      {order.tableNumber && (
                        <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                          Table {order.tableNumber}
                        </span>
                      )}
                      {order.customerName && (
                        <span className="text-sm text-muted-foreground truncate font-medium">· {order.customerName}</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(order.createdAt)} · {items.length} {items.length === 1 ? "item" : "items"}
                    </div>
                  </div>

                  <span className="text-sm sm:text-base font-bold font-mono text-foreground shrink-0">₹{order.grandTotal.toFixed(2)}</span>

                  {isExpanded ? (
                    <ChevronUp className="size-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronDown className="size-5 text-muted-foreground shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="border-t border-border/60 px-3.5 sm:px-5 py-4 sm:py-5 space-y-4 bg-muted/20 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      {order.customerName && (
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Name</span>
                          <p className="font-semibold text-foreground">{order.customerName}</p>
                        </div>
                      )}
                      {order.customerPhone && (
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone</span>
                          <p className="font-semibold text-foreground">{order.customerPhone}</p>
                        </div>
                      )}
                      {order.tableNumber && (
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Table</span>
                          <p className="font-bold text-primary">Table {order.tableNumber}</p>
                        </div>
                      )}
                      {order.deliveryAddress && (
                        <div className="col-span-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Delivery Address</span>
                          <p className="font-semibold text-foreground">{order.deliveryAddress}</p>
                        </div>
                      )}
                    </div>

                    {/* Order items */}
                    <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
                      <div className="divide-y divide-border/60">
                        {items.map((item, i) => (
                          <div key={i} className="flex items-center justify-between px-4 py-2.5 text-sm">
                            <span>
                              <span className="font-bold text-primary">{item.quantity}x</span> <span className="font-medium text-foreground">{item.name}</span>
                            </span>
                            <span className="font-bold font-mono text-foreground">₹{(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-border/60 px-4 py-3 flex items-center justify-between text-sm bg-muted/30">
                        <span className="font-bold text-foreground">Grand Total</span>
                        <span className="font-bold font-mono text-base text-foreground">₹{order.grandTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    {order.notes && (
                      <div className="text-sm rounded-2xl bg-amber-500/10 border border-amber-500/20 p-3">
                        <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Order Notes</span>
                        <p className="italic text-foreground mt-0.5">&ldquo;{order.notes}&rdquo;</p>
                      </div>
                    )}

                    {order.bill && (
                      <div className={`rounded-2xl border p-4 space-y-3 shadow-sm ${
                        order.bill.paymentStatus === "PENDING_VERIFICATION"
                          ? "border-amber-500/50 bg-amber-500/10"
                          : "border-border/60 bg-card"
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Payment Status</span>
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                            order.bill.paymentStatus === "PAID"
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                              : order.bill.paymentStatus === "PENDING_VERIFICATION"
                              ? "bg-amber-500 text-white border-amber-600 animate-pulse"
                              : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          }`}>
                            {order.bill.paymentStatus === "PENDING_VERIFICATION" ? "CLAIMED PAID (VERIFY)" : order.bill.paymentStatus}
                          </span>
                        </div>
                        {order.bill.paymentMethod && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Method</span>
                            <span className="text-xs font-bold text-foreground">{order.bill.paymentMethod}</span>
                          </div>
                        )}
                        {order.bill.paymentStatus !== "PAID" && (
                          <div className="pt-2 border-t border-border/60 space-y-2">
                            {order.bill.paymentStatus === "PENDING_VERIFICATION" && (
                              <button
                                onClick={() => handlePaymentUpdate(order.id, "PAID", order.bill!.paymentMethod || "ONLINE")}
                                className="w-full h-10 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5"
                              >
                                <Check className="size-4" />
                                Approve Payment (Mark Paid)
                              </button>
                            )}
                            <div className="flex flex-wrap gap-2">
                              <span className="w-full text-xs font-semibold text-muted-foreground">Or mark paid via:</span>
                              {["CASH", "CARD", "ONLINE"].map(method => (
                                <button
                                  key={method}
                                  onClick={() => handlePaymentUpdate(order.id, "PAID", method)}
                                  className="h-9 flex-1 rounded-xl bg-primary/10 text-primary text-xs font-bold border border-primary/20 hover:bg-primary/20 transition-colors"
                                >
                                  {method}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={() => window.open(`/track/${order.trackingToken}`, "_blank")}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <Link2 className="size-4" />
                        <span>Track</span>
                      </button>
                      {order.bill && (
                        <>
                          <button
                            onClick={() => window.open(`/api/bill/${order.bill!.token}/pdf`, "_blank")}
                            className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                          >
                            <ReceiptText className="size-4" />
                            <span>PDF</span>
                          </button>
                          <button
                            onClick={() => window.open(`/bill/${order.bill!.token}/print`, "_blank")}
                            className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 active:scale-95 transition-all shadow-sm min-h-[44px]"
                          >
                            <Printer className="size-4" />
                            <span>Print</span>
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => notifyNewOrder(order.orderNumber)}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <Bell className="size-4" />
                        <span>Test Alert</span>
                      </button>
                    </div>

                    {nextStatuses.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-border/60">
                        {nextStatuses.map((nextStatus) => {
                          const nextConfig = STATUS_CONFIG[nextStatus];
                          const isUpdating = Boolean(updatingOrderIds[order.id]);
                          return (
                            <button
                              key={nextStatus}
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(order.id, nextStatus)}
                              className={`h-11 inline-flex items-center gap-2 rounded-xl px-4 text-xs font-bold border transition-all min-h-[44px] ${nextConfig.color} hover:scale-[1.02] active:scale-[0.98] shadow-sm disabled:opacity-50 disabled:pointer-events-none`}
                            >
                              {isUpdating ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <nextConfig.icon className="size-4" />
                              )}
                              <span>Move to {nextConfig.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ManualOrderModal 
        isOpen={manualModalOpen} 
        onClose={() => setManualModalOpen(false)} 
        onSuccess={fetchOrders} 
      />
    </div>
  );
}
