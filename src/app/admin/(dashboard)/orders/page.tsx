"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback, useRef } from "react";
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
  Zap,
  ArrowUpDown,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ArrowRight,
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
  PENDING: ["ACCEPTED", "PREPARING", "READY", "CANCELLED"],
  ACCEPTED: ["PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"],
  PREPARING: ["READY", "SERVED", "COMPLETED", "CANCELLED"],
  READY: ["SERVED", "COMPLETED", "CANCELLED"],
  SERVED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const PRIMARY_NEXT_STATUS: Record<string, { nextStatus: string; label: string }> = {
  PENDING: { nextStatus: "ACCEPTED", label: "Accept" },
  ACCEPTED: { nextStatus: "PREPARING", label: "Prepare" },
  PREPARING: { nextStatus: "READY", label: "Ready" },
  READY: { nextStatus: "SERVED", label: "Serve" },
  SERVED: { nextStatus: "COMPLETED", label: "Complete" },
};

const STATUS_PRIORITY: Record<string, number> = {
  PENDING: 1,
  ACCEPTED: 2,
  PREPARING: 3,
  READY: 4,
  SERVED: 5,
  COMPLETED: 6,
  CANCELLED: 7,
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"newestFirst" | "activeFirst">("newestFirst");
  const [kdsMode, setKdsMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [updatingOrderIds, setUpdatingOrderIds] = useState<Record<string, boolean>>({});

  const recentlyUpdatedRef = useRef<Record<string, { status: string; timestamp: number }>>({});
  const requestSeqRef = useRef<number>(0);

  const fetchOrders = useCallback(async () => {
    const currentSeq = ++requestSeqRef.current;
    try {
      const res = await fetch(`/api/orders?_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Pragma": "no-cache",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      
      // Discard stale out-of-order responses
      if (currentSeq < requestSeqRef.current) return;

      if (Array.isArray(data)) {
        const now = Date.now();
        setOrders(
          data.map((serverOrder: Order) => {
            const recent = recentlyUpdatedRef.current[serverOrder.id];
            if (recent) {
              const serverPriority = STATUS_PRIORITY[serverOrder.status] || 0;
              const recentPriority = STATUS_PRIORITY[recent.status] || 0;
              
              // If server has caught up or moved ahead, clean up optimistic entry
              if (serverOrder.status === recent.status || serverPriority >= recentPriority) {
                delete recentlyUpdatedRef.current[serverOrder.id];
                return serverOrder;
              }

              // Otherwise protect optimistic status for max 5 seconds
              if (now - recent.timestamp < 5000) {
                return { ...serverOrder, status: recent.status };
              } else {
                delete recentlyUpdatedRef.current[serverOrder.id];
              }
            }
            return serverOrder;
          })
        );
      }
    } catch {
      // Best-effort silent refresh
    } finally {
      if (currentSeq >= requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchOrders();

    // Fast 3.5-second polling fallback guarantees zero noticeable lag if SSE drops or network fluctuates
    const pollInterval = setInterval(fetchOrders, 3500);

    // Instant zero-delay refresh whenever admin switches back to this tab
    const handleFocus = () => fetchOrders();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") fetchOrders();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchOrders]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Best-effort fallback
    }
  };

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connectSSE() {
      if (eventSource) {
        try {
          eventSource.close();
        } catch {}
      }

      eventSource = new EventSource("/api/orders/stream");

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

      eventSource.onerror = () => {
        if (eventSource && eventSource.readyState === EventSource.CLOSED) {
          reconnectTimer = setTimeout(connectSSE, 3000);
        }
      };
    }

    connectSSE();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (eventSource) {
        try {
          eventSource.close();
        } catch {}
      }
    };
  }, [fetchOrders]);

  async function notifyNewOrder(orderNumber: number) {
    try {
      if (typeof window === "undefined" || !soundEnabled) return;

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
    recentlyUpdatedRef.current[id] = { status, timestamp: Date.now() };

    // Optimistically update order status in place so it reflects immediately without jump
    const previousOrders = orders;
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status } : o))
    );

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed to update order" }));
        toast.error(data.error || `Failed to move order to ${status}`);
        delete recentlyUpdatedRef.current[id];
        setOrders(previousOrders); // Rollback
        return;
      }
      toast.success(`Order moved to ${status.toLowerCase()}`);
      fetchOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update order");
      delete recentlyUpdatedRef.current[id];
      setOrders(previousOrders); // Rollback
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

  const activeOrdersCount = orders.filter(
    (o) => o.status !== "COMPLETED" && o.status !== "CANCELLED"
  ).length;

  const filteredOrders = orders
    .filter((o) => {
      if (filterStatus === "active") {
        return o.status !== "COMPLETED" && o.status !== "CANCELLED";
      }
      if (filterStatus === "all") return true;
      return o.status === filterStatus;
    })
    .sort((a, b) => {
      if (sortBy === "activeFirst") {
        const pA = STATUS_PRIORITY[a.status] ?? 99;
        const pB = STATUS_PRIORITY[b.status] ?? 99;
        if (pA !== pB) return pA - pB;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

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
          {/* Operational Sort Mode Toggle */}
          <div className="inline-flex items-center rounded-2xl border border-border/60 bg-card p-1 text-xs font-semibold shadow-xs">
            <button
              onClick={() => setSortBy("activeFirst")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 transition-all ${
                sortBy === "activeFirst"
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Prioritize active kitchen/table orders at top"
            >
              <Zap className="size-3.5 text-amber-400" />
              <span>Active First</span>
            </button>
            <button
              onClick={() => setSortBy("newestFirst")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 transition-all ${
                sortBy === "newestFirst"
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Strict chronological ordering"
            >
              <ArrowUpDown className="size-3.5" />
              <span>Newest First</span>
            </button>
          </div>

          <button
            onClick={() => setManualModalOpen(true)}
            className="inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl bg-emerald-600 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 hover:shadow hover:scale-[1.01] active:scale-[0.99] transition-all"
          >
            <PlusCircle className="size-4" />
            <span>Create Manual Order</span>
          </button>
          <button
            onClick={() => {
              setKdsMode((v) => !v);
              if (!kdsMode) {
                // Default to active kitchen view when opening KDS
                setFilterStatus("active");
              }
            }}
            className={`inline-flex h-11 items-center gap-2 rounded-2xl border border-border/60 px-4 text-sm font-bold transition-all ${
              kdsMode
                ? "bg-primary text-primary-foreground border-primary shadow-md"
                : "bg-card hover:bg-muted text-foreground"
            }`}
          >
            <ChefHat className="size-4" />
            <span>{kdsMode ? "Exit KDS" : "KDS Mode"}</span>
          </button>

          {kdsMode && (
            <>
              <button
                onClick={toggleFullscreen}
                className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-border/60 bg-card px-3 text-xs font-bold hover:bg-muted transition-all"
                title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                <span className="hidden sm:inline">{isFullscreen ? "Windowed" : "Fullscreen"}</span>
              </button>
              <button
                onClick={() => setSoundEnabled((v) => !v)}
                className={`inline-flex h-11 items-center gap-1.5 rounded-2xl border px-3 text-xs font-bold transition-all ${
                  soundEnabled
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-600"
                    : "bg-muted text-muted-foreground border-border/60"
                }`}
                title={soundEnabled ? "Mute kitchen bell" : "Unmute kitchen bell"}
              >
                {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                <span className="hidden sm:inline">{soundEnabled ? "Sound ON" : "Muted"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 p-1.5 bg-card/80 border border-border/60 rounded-3xl shadow-sm overflow-x-auto no-scrollbar">
        {[
          { id: "all", label: "All Orders", count: orders.length },
          { id: "active", label: "Active Orders", count: activeOrdersCount, isSpecial: true },
          { id: "PENDING", label: "Pending", count: statusCounts["PENDING"] || 0 },
          { id: "ACCEPTED", label: "Accepted", count: statusCounts["ACCEPTED"] || 0 },
          { id: "PREPARING", label: "Preparing", count: statusCounts["PREPARING"] || 0 },
          { id: "READY", label: "Ready", count: statusCounts["READY"] || 0 },
          { id: "SERVED", label: "Served", count: statusCounts["SERVED"] || 0 },
          { id: "COMPLETED", label: "Completed", count: statusCounts["COMPLETED"] || 0 },
          { id: "CANCELLED", label: "Cancelled", count: statusCounts["CANCELLED"] || 0 },
        ].map((tab) => {
          const config = tab.id === "all" || tab.id === "active" ? null : STATUS_CONFIG[tab.id];
          const isActive = filterStatus === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                isActive
                  ? tab.id === "active"
                    ? "bg-amber-500 text-white shadow-sm font-black border border-amber-600"
                    : config
                    ? `${config.color} border shadow-sm`
                    : "bg-primary text-primary-foreground shadow-sm"
                  : tab.id === "active" && activeOrdersCount > 0
                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 font-bold"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              {tab.id === "active" && (
                <Zap className={`size-3.5 ${activeOrdersCount > 0 ? "text-amber-400 fill-amber-400 animate-pulse" : ""}`} />
              )}
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${isActive ? "bg-background/40" : "bg-muted text-muted-foreground"}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Orders Banner in 'active' or 'all' View */}
      {(filterStatus === "active" || filterStatus === "all") && activeOrdersCount > 0 && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-medium">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span>
              <strong>{activeOrdersCount} Live {activeOrdersCount === 1 ? "Order" : "Orders"}</strong> in kitchen & dining workflow. Orders remain visible in &ldquo;Active Orders&rdquo; as they progress.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-amber-700/80 dark:text-amber-400/80 hidden sm:inline">
            Floor & KDS Sync
          </span>
        </div>
      )}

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
          {filteredOrders.map((order, index) => {
            const config = STATUS_CONFIG[order.status];
            const StatusIcon = config.icon;
            const items = parseItems(order.items);
            const isExpanded = kdsMode || expandedId === order.id;
            const nextStatuses = STATUS_FLOW[order.status] || [];
            const primaryNext = PRIMARY_NEXT_STATUS[order.status];
            const isUpdatingThisOrder = Boolean(updatingOrderIds[order.id]);

            const elapsedMins = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000);
            const timerColor = elapsedMins < 10
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              : elapsedMins < 20
              ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
              : "bg-rose-500/15 text-rose-600 border-rose-500/30 animate-pulse font-bold";

            const isFirstResolvedOrder =
              filterStatus === "all" &&
              sortBy === "activeFirst" &&
              (order.status === "COMPLETED" || order.status === "CANCELLED") &&
              index > 0 &&
              filteredOrders[index - 1].status !== "COMPLETED" &&
              filteredOrders[index - 1].status !== "CANCELLED";

            return (
              <div key={order.id} className="space-y-3.5">
                {isFirstResolvedOrder && (
                  <div className="pt-6 pb-2 flex items-center gap-3">
                    <div className="h-px bg-border/60 flex-1" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/60 px-3 py-1 rounded-full border border-border/40">
                      Completed & Past History ({filteredOrders.length - activeOrdersCount})
                    </span>
                    <div className="h-px bg-border/60 flex-1" />
                  </div>
                )}

                <div
                  className="rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm hover:shadow-md transition-all"
                >
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    className="w-full flex items-center gap-3 sm:gap-4 px-3.5 sm:px-5 py-3 sm:py-4 text-left hover:bg-muted/30 transition-colors cursor-pointer select-none"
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
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${timerColor}`}>
                          <Clock className="size-3" />
                          <span>{elapsedMins < 1 ? "Just now" : `${elapsedMins}m`}</span>
                        </span>
                        {order.customerName && (
                          <span className="text-sm text-muted-foreground truncate font-medium">· {order.customerName}</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(order.createdAt)} · {items.length} {items.length === 1 ? "item" : "items"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      {primaryNext && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusUpdate(order.id, primaryNext.nextStatus);
                          }}
                          disabled={isUpdatingThisOrder}
                          className={`h-8 sm:h-9 px-2.5 sm:px-3 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 shadow-xs transition-all ${
                            STATUS_CONFIG[primaryNext.nextStatus]?.color || "bg-primary text-white"
                          } hover:scale-105 active:scale-95 disabled:opacity-50`}
                          title={`Quick advance to ${primaryNext.label}`}
                        >
                          {isUpdatingThisOrder ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <span>{primaryNext.label}</span>
                          )}
                        </button>
                      )}

                      <span className="text-sm sm:text-base font-bold font-mono text-foreground">₹{order.grandTotal.toFixed(2)}</span>

                      {isExpanded ? (
                        <ChevronUp className="size-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="size-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>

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

                    {/* KDS Station Quick Bump */}
                    {kdsMode && primaryNext && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusUpdate(order.id, primaryNext.nextStatus);
                          }}
                          disabled={isUpdatingThisOrder}
                          className={`w-full h-12 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all ${
                            STATUS_CONFIG[primaryNext.nextStatus]?.color || "bg-primary text-white"
                          } hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50`}
                        >
                          {isUpdatingThisOrder ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <>
                              <span>BUMP TO {primaryNext.label}</span>
                              <ArrowRight className="size-4" />
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={() => {
                          const target = order.trackingToken || order.id;
                          window.open(`/track/${target}`, "_blank");
                        }}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <Link2 className="size-4" />
                        <span>Track</span>
                      </button>
                      <button
                        onClick={() => {
                          const token = order.bill?.token || order.trackingToken || order.id;
                          window.open(`/bill/${token}`, "_blank");
                        }}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <ReceiptText className="size-4" />
                        <span>View Bill</span>
                      </button>
                      <button
                        onClick={() => {
                          const token = order.bill?.token || order.trackingToken || order.id;
                          window.open(`/api/bill/${token}/pdf`, "_blank");
                        }}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-border/60 bg-card hover:bg-muted active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <ReceiptText className="size-4" />
                        <span>PDF</span>
                      </button>
                      <button
                        onClick={() => {
                          const token = order.bill?.token || order.trackingToken || order.id;
                          window.open(`/bill/${token}/print`, "_blank");
                        }}
                        className="h-10 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 active:scale-95 transition-all shadow-sm min-h-[44px]"
                      >
                        <Printer className="size-4" />
                        <span>Print</span>
                      </button>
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
