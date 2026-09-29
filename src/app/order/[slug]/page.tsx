"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback, use, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  X,
  Send,
  CircleDot,
  MapPin,
  ChevronUp,
  Loader2,
  Store,
  WifiOff,
  Search,
  BellRing,
  Receipt,
  Mail,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Compass,
  ClipboardList,
} from "lucide-react";
import { EmailOtpModal } from "@/components/email-otp-modal";

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  unit: string | null;
  foodType: string;
  isAvailable: boolean;
  stock: number | null;
}

interface Category {
  id: string;
  name: string;
  products: Product[];
}

interface Tax {
  id: string;
  name: string;
  type: string;
  value: number;
  appliesTo: string;
  categoryId: string | null;
}

interface ShopData {
  id: string;
  slug: string;
  businessName: string;
  businessType: string;
  logoUrl: string | null;
  phone: string | null;
  whatsappNumber: string;
  currency: string;
  address: string | null;
  upiId: string | null;
  paymentQrImageUrl: string | null;
  acceptCash: boolean;
  requireCustomerName: boolean;
  requirePhone: boolean;
  requireTableNumber: boolean;
  requireDeliveryAddress: boolean;
  allowNotes: boolean;
  orderDeliveryMethod: "WHATSAPP" | "DIRECT" | "BOTH";
  numberOfTables: number;
  menuIsLive: boolean;
  subscription: {
    plan: string;
  } | null;
  categories: Category[];
  taxes: Tax[];
}

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  categoryId: string;
}

const FOOD_TYPE_COLORS: Record<string, string> = {
  VEG: "text-emerald-600 dark:text-emerald-400",
  NON_VEG: "text-rose-600 dark:text-rose-400",
  VEGAN: "text-green-500 dark:text-green-400",
  EGG: "text-amber-500 dark:text-amber-400",
};

export default function OrderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const searchParams = useSearchParams();

  const [shop, setShop] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string>("ALL");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [customerForm, setCustomerForm] = useState({
    name: "",
    email: "",
    phone: "",
    tableNumber: "",
    deliveryAddress: "",
    notes: "",
  });
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [sending, setSending] = useState(false);
  const [notifying, setNotifying] = useState<string | null>(null);
  const [placedOrders, setPlacedOrders] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<{ billToken: string; grandTotal: number } | null>(null);

  const tableNumberFromQuery = searchParams.get("table");
  const [activeTableNumber, setActiveTableNumber] = useState<string>(tableNumberFromQuery || "");

  // Persist table number to localStorage whenever scanned or updated
  useEffect(() => {
    if (tableNumberFromQuery) {
      setActiveTableNumber(tableNumberFromQuery);
      try {
        localStorage.setItem(`dinova_active_table_${slug}`, tableNumberFromQuery);
      } catch {
        // Ignore
      }
    } else {
      try {
        const savedTable = localStorage.getItem(`dinova_active_table_${slug}`);
        if (savedTable) {
          setActiveTableNumber(savedTable);
        }
      } catch {
        // Ignore
      }
    }
  }, [slug, tableNumberFromQuery]);

  // Keep customerForm.tableNumber in sync
  useEffect(() => {
    if (activeTableNumber) {
      setCustomerForm((prev) => ({
        ...prev,
        tableNumber: prev.tableNumber || activeTableNumber,
      }));
    }
  }, [activeTableNumber]);

  const historyKey = `dinova-orders-${slug}${activeTableNumber ? `-${activeTableNumber}` : ''}`;

  // Body scroll-locking when modals or drawers are open
  useEffect(() => {
    if (showCart || showCheckout || showOtpModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [showCart, showCheckout, showOtpModal]);

  // Load localStorage history on mount
  useEffect(() => {
    try {
      const history = localStorage.getItem(historyKey);
      if (history) {
        const parsed = JSON.parse(history);
        // Filter out entries older than 4 hours
        const fourHoursAgo = Date.now() - 4 * 60 * 60 * 1000;
        const recent = parsed.filter((o: any) => new Date(o.date).getTime() > fourHoursAgo);
        setPlacedOrders(recent);
      }
    } catch {
      // Ignore
    }
  }, [historyKey]);

  const activeBillToken = placedOrders[0]?.billToken;

  // Fetch active session from server for table or device's placed order & reconcile status
  useEffect(() => {
    if (!shop?.id || (!activeBillToken && !activeTableNumber)) {
      setActiveSession(null);
      return;
    }

    async function fetchSession() {
      try {
        const billParam = activeBillToken ? `&billToken=${encodeURIComponent(activeBillToken)}` : "";
        const tableParam = activeTableNumber ? `&tableNumber=${encodeURIComponent(activeTableNumber)}` : "";
        const res = await fetch(`/api/orders/session?shopId=${shop!.id}${billParam}${tableParam}&_t=${Date.now()}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.billToken) {
          if (data.isPaid) {
            // Bill was settled as PAID by cashier
            setActiveSession(null);
            setPlacedOrders([]);
            try {
              localStorage.removeItem(historyKey);
            } catch {}
          } else {
            setActiveSession(data);
            if (Array.isArray(data.orders) && data.orders.length > 0) {
              setPlacedOrders(data.orders);
              try {
                localStorage.setItem(historyKey, JSON.stringify(data.orders));
              } catch {}
            }
          }
        } else {
          // No active bill exists for this table/session on server
          if (activeBillToken) {
            setActiveSession(null);
            setPlacedOrders([]);
            try {
              localStorage.removeItem(historyKey);
            } catch {}
          }
        }
      } catch {
        // preserve existing state on network error
      }
    }

    fetchSession();
    const interval = setInterval(fetchSession, 4000);
    return () => clearInterval(interval);
  }, [shop?.id, activeBillToken, activeTableNumber, historyKey]);

  const runningBillTotal = useMemo(() => {
    if (activeSession && activeSession.grandTotal > 0) return activeSession.grandTotal;
    return placedOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
  }, [placedOrders, activeSession]);

  function handleRepeatOrder(pastOrder: any) {
    if (!shop) return;
    let addedCount = 0;
    pastOrder.items.forEach((pastItem: any) => {
      let foundProduct: Product | null = null;
      let foundCategoryId = "";
      for (const cat of shop.categories) {
        const prod = cat.products.find((p) => p.name === pastItem.name);
        if (prod) {
          foundProduct = prod;
          foundCategoryId = cat.id;
          break;
        }
      }
      if (foundProduct) {
        setCart((prev) => {
          const existingIndex = prev.findIndex((i) => i.productId === foundProduct!.id);
          if (existingIndex > -1) {
            return prev.map((i, idx) =>
              idx === existingIndex ? { ...i, quantity: pastItem.quantity } : i
            );
          } else {
            return [
              ...prev,
              {
                productId: foundProduct!.id,
                name: foundProduct!.name,
                price: foundProduct!.price,
                quantity: pastItem.quantity,
                categoryId: foundCategoryId,
              },
            ];
          }
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      toast.success("Order repeated! Items loaded into cart.");
    } else {
      toast.error("Items from this order are no longer available.");
    }
  }

  const fetchShop = useCallback(async () => {
    try {
      const res = await fetch(`/api/shop/${slug}`);
      if (res.status === 404) {
        setError("Shop not found");
        return;
      }
      if (res.status === 503) {
        setError("offline");
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      setShop(data);
      if (data.categories.length > 0) {
        setActiveCategory(data.categories[0].id);
      }
    } catch {
      setError("Failed to load menu");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  useEffect(() => {
    const tableFromQuery = searchParams.get("table");
    if (!tableFromQuery) return;
    setCustomerForm((prev) => ({ ...prev, tableNumber: tableFromQuery }));
  }, [searchParams]);

  // Cart operations
  function addToCart(product: Product, categoryId: string) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          categoryId,
        },
      ];
    });
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  function getCartQuantity(productId: string) {
    return cart.find((i) => i.productId === productId)?.quantity || 0;
  }

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const taxBreakdown = (shop?.taxes || [] as any[])
    .filter((t) => t.isEnabled)
    .map((tax) => {
      let amount = 0;
      let taxableAmount = 0;

      if (tax.appliesTo === "ENTIRE_BILL") {
        taxableAmount = subtotal;
      } else if (tax.appliesTo === "CATEGORY" && tax.categoryId) {
        taxableAmount = cart
          .filter((i) => i.categoryId === tax.categoryId)
          .reduce((sum, i) => sum + i.price * i.quantity, 0);
      }

      if (tax.type === "PERCENTAGE") {
        amount = (taxableAmount * tax.value) / 100;
      } else {
        // If this is a FLAT tax and the customer has already placed orders in this session,
        // don't apply the flat tax again to this specific checkout (it's already on the main bill)
        if (placedOrders.length > 0) {
          amount = 0;
        } else {
          amount = tax.value;
        }
      }
      return {
        name: tax.name,
        amount,
        rate: tax.type === "PERCENTAGE" ? `${tax.value}%` : `₹${tax.value}`
      };
    });

  const totalTax = taxBreakdown.reduce((sum, t) => sum + t.amount, 0);
  const grandTotal = subtotal + totalTax;
  const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  const opensWhatsApp =
    shop?.orderDeliveryMethod === "WHATSAPP" ||
    shop?.orderDeliveryMethod === "BOTH";

  async function handleOrder() {
    if (!shop || sending) return;
    setSending(true);

    // Build WhatsApp message without emojis to prevent encoding issues on WhatsApp Web/App
    const lines = [
      `*New Order - ${shop.businessName}*`,
      ``,
    ];

    if (customerForm.name) lines.push(`*Name:* ${customerForm.name}`);
    if (customerForm.phone) lines.push(`*Phone:* ${customerForm.phone}`);
    if (customerForm.tableNumber) lines.push(`*Table:* ${customerForm.tableNumber}`);
    if (customerForm.deliveryAddress) lines.push(`*Address:* ${customerForm.deliveryAddress}`);

    lines.push(``);
    lines.push(`*Items:*`);
    cart.forEach((item) => {
      lines.push(`  ${item.quantity}x ${item.name} - ₹${(item.price * item.quantity).toFixed(2)}`);
    });

    lines.push(``);
    lines.push(`*Subtotal:* ₹${subtotal.toFixed(2)}`);
    taxBreakdown.forEach((t) => {
      if (t.amount > 0) {
        lines.push(`  ${t.name} (${t.rate}): ₹${t.amount.toFixed(2)}`);
      }
    });
    lines.push(`*Grand Total: ₹${grandTotal.toFixed(2)}*`);

    if (customerForm.notes) {
      lines.push(``);
      lines.push(`*Notes:* ${customerForm.notes}`);
    }

    const message = lines.join("\n");

    let createdOrderId: string | null = null;
    let trackingToken: string | null = null;
    let billToken: string | null = null;
    let savedOrderNum: string | number = "New";

    // Save to DB
    try {
      const saveRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug: slug,
          customerName: customerForm.name || null,
          customerPhone: customerForm.phone || null,
          tableNumber: customerForm.tableNumber || null,
          deliveryAddress: customerForm.deliveryAddress || null,
          notes: customerForm.notes || null,
          items: cart.map((i) => ({
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            categoryId: i.categoryId,
          })),
          subtotal,
          taxBreakdown,
          grandTotal,
          billToken: activeSession?.billToken || activeBillToken || null,
          clientRequestId: `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        }),
      });

      if (saveRes.ok) {
        const saved = await saveRes.json();
        createdOrderId = saved.orderId ?? null;
        trackingToken = saved.trackingToken ?? null;
        billToken = saved.billToken ?? null;
        savedOrderNum = saved.orderNumber ?? "New";
      }
    } catch {
      // Best-effort
    }

    // Save to LocalStorage history scoped to active bill session
    if (trackingToken) {
      const newPastOrder = {
        token: trackingToken,
        billToken: billToken,
        orderNumber: savedOrderNum,
        date: new Date().toISOString(),
        items: cart.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
        grandTotal,
      };
      try {
        const existing = JSON.parse(localStorage.getItem(historyKey) || "[]");
        // Keep unique orders from this dining session
        const sessionOrders = [
          newPastOrder,
          ...existing.filter((o: any) => o.token !== trackingToken && (!billToken || o.billToken === billToken)),
        ];
        localStorage.setItem(historyKey, JSON.stringify(sessionOrders));
        setPlacedOrders(sessionOrders);
      } catch {
        // Ignore
      }
    }

    if (opensWhatsApp) {
      const whatsappUrl = `https://wa.me/${shop.whatsappNumber}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, "_blank");

      if (trackingToken) {
        toast.success("Order details loaded to WhatsApp!");
      }
    } else if (createdOrderId && trackingToken) {
      toast.success("Order placed successfully!");
    } else {
      toast.error("Could not place order. Please try again.");
      setSending(false);
      return;
    }

    setSending(false);
    setShowCheckout(false);
    setCart([]);
    setCustomerForm({
      name: "",
      email: "",
      phone: "",
      tableNumber: searchParams.get("table") || "",
      deliveryAddress: "",
      notes: "",
    });
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Loading menu…</p>
        </div>
      </div>
    );
  }

  // Error states
  // Action handling for notifications
  async function handleNotification(type: "CALL_STAFF" | "REQUEST_BILL") {
    if (notifying) return;
    
    // Require table number if shop requires it
    if (!customerForm.tableNumber && shop?.requireTableNumber) {
      toast.error("Please enter your table number below first.");
      document.getElementById("customer-details-form")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setNotifying(type);
    try {
      const res = await fetch(`/api/shop/${slug}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, tableNumber: customerForm.tableNumber }),
      });

      if (!res.ok) throw new Error();
      toast.success(type === "CALL_STAFF" ? "Staff has been notified!" : "Bill requested! Staff will be right with you.");
    } catch {
      toast.error("Failed to send request. Please try again.");
    } finally {
      setNotifying(null);
    }
  }

  if (error === "offline") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center space-y-3 max-w-xs">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-muted">
            <WifiOff className="size-7 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-bold">Menu Offline</h1>
          <p className="text-sm text-muted-foreground">
            This menu is currently unavailable. Please check back later.
          </p>
        </div>
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center space-y-3 max-w-xs">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-muted">
            <Store className="size-7 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-bold">Shop Not Found</h1>
          <p className="text-sm text-muted-foreground">
            The menu you&apos;re looking for doesn&apos;t exist or has been removed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-[calc(7.5rem+env(safe-area-inset-bottom))] overflow-x-hidden">
      {/* Shop Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center gap-3">
            {shop.logoUrl ? (
              <img
                src={shop.logoUrl}
                alt={shop.businessName}
                className="size-10 rounded-xl object-cover shadow-sm shrink-0"
              />
            ) : (
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-sm shrink-0">
                {shop.businessName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-bold text-base truncate">{shop.businessName}</h1>
              {shop.address && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                  <MapPin className="size-3 shrink-0" />
                  {shop.address}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="max-w-lg mx-auto px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search for food..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-10 py-2.5 rounded-2xl border bg-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all min-h-[44px]"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                aria-label="Clear search query"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-10 flex items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-transform"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="max-w-lg mx-auto px-4 pb-3 flex gap-2">
          <button
            onClick={() => handleNotification("CALL_STAFF")}
            disabled={notifying !== null}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 min-h-[44px] active:scale-98"
          >
            {notifying === "CALL_STAFF" ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />}
            Call Staff
          </button>
          <button
            onClick={() => handleNotification("REQUEST_BILL")}
            disabled={notifying !== null}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 min-h-[44px] active:scale-98"
          >
            {notifying === "REQUEST_BILL" ? <Loader2 className="size-4 animate-spin" /> : <Receipt className="size-4" />}
            Request Bill
          </button>
        </div>

        {/* Category tabs */}
        {shop.categories.length > 1 && !searchQuery && (
          <div className="border-t">
            <div className="max-w-lg mx-auto">
              <div className="flex overflow-x-auto px-4 gap-2 py-2.5 no-scrollbar touch-pan-x overscroll-x-contain">
                {shop.categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      document.getElementById(`cat-${cat.id}`)?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all shrink-0 min-h-[40px] flex items-center active:scale-95 ${activeCategory === cat.id
                        ? "bg-primary text-primary-foreground shadow-sm scale-100"
                        : "text-muted-foreground hover:bg-muted bg-muted/40"
                      }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dietary Filters */}
        <div className="max-w-lg mx-auto px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "ALL", label: "All" },
            { id: "VEG", label: "Veg", dot: "bg-emerald-500" },
            { id: "NON_VEG", label: "Non-Veg", dot: "bg-rose-500" },
            { id: "VEGAN", label: "Vegan", dot: "bg-green-500" },
            { id: "EGG", label: "Egg", dot: "bg-amber-500" },
          ].map((df) => (
            <button
              key={df.id}
              onClick={() => setDietaryFilter(df.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition-all shrink-0 ${
                dietaryFilter === df.id
                  ? "bg-foreground text-background shadow-xs font-bold"
                  : "bg-card border border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {df.dot && <span className={`size-2 rounded-full ${df.dot}`} />}
              <span>{df.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Menu */}
      <main className="max-w-lg mx-auto px-4 py-4 space-y-6">
        {placedOrders.length > 0 && (
          <div className="rounded-2xl border bg-card p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" /> {activeTableNumber ? `Table ${activeTableNumber} Orders` : "Your Recent Orders"}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {placedOrders.length} {placedOrders.length === 1 ? "order" : "orders"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrders([]);
                    try {
                      localStorage.removeItem(historyKey);
                    } catch {}
                  }}
                  className="text-[11px] text-muted-foreground hover:text-foreground px-2 py-1 rounded border hover:bg-muted transition-colors min-h-[32px] flex items-center"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="space-y-3 max-h-48 overflow-y-auto divide-y divide-border">
              {placedOrders.map((pastOrder, idx) => (
                <div key={pastOrder.token} className="pt-2.5 first:pt-0 space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-semibold">Order #{pastOrder.orderNumber}</span>
                    <span>{new Date(pastOrder.date).toLocaleDateString("en-IN")}</span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {pastOrder.items.map((i: any) => `${i.quantity}x ${i.name}`).join(", ")}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-bold font-mono">₹{pastOrder.grandTotal.toFixed(2)}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRepeatOrder(pastOrder)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-semibold transition-colors min-h-[36px] flex items-center gap-1.5"
                      >
                        <RotateCcw className="size-3.5" />
                        <span>Repeat</span>
                      </button>
                      <a
                        href={`/track/${pastOrder.token}`}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground font-semibold transition-colors border min-h-[36px] flex items-center gap-1.5"
                      >
                        <Compass className="size-3.5" />
                        <span>Track</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {shop.categories.map((cat) => {
          const filteredProducts = cat.products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
              (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
            if (!matchesSearch) return false;
            if (dietaryFilter === "ALL") return true;
            return p.foodType === dietaryFilter;
          });
          
          if (filteredProducts.length === 0) return null;

          return (
            <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-36">
              <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                {cat.name}
                <span className="text-xs font-normal text-muted-foreground">
                  ({filteredProducts.length})
                </span>
              </h2>

              <div className="space-y-2.5">
                {filteredProducts.map((product) => {
                  const qty = getCartQuantity(product.id);
                  const ftColor = FOOD_TYPE_COLORS[product.foodType];

                return (
                  <div
                    key={product.id}
                    className={`rounded-2xl border bg-card p-3.5 transition-all ${qty > 0 ? "ring-1 ring-primary/40 shadow-sm" : "hover:border-primary/20"
                      } ${!product.isAvailable ? "opacity-50" : ""}`}
                  >
                    <div className="flex gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {ftColor && (
                            <CircleDot className={`size-3.5 shrink-0 ${ftColor}`} />
                          )}
                          <h3 className="text-sm font-semibold truncate">
                            {product.name}
                          </h3>
                        </div>
                        {product.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-sm font-bold font-mono text-foreground">
                            ₹{product.price.toFixed(2)}
                          </span>
                          {product.unit && (
                            <span className="text-xs text-muted-foreground">
                              / {product.unit}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Add/quantity controls */}
                      <div className="flex flex-col items-end justify-between shrink-0">
                        {product.imageUrl && (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="size-14 sm:size-16 rounded-xl object-cover border border-border/40 shadow-xs"
                          />
                        )}
                        <div className="mt-2">
                          {!product.isAvailable ? (
                            <span className="text-[11px] font-medium text-destructive bg-destructive/10 px-2.5 py-1 rounded-full">
                              Unavailable
                            </span>
                          ) : qty === 0 ? (
                            <button
                              onClick={() => addToCart(product, cat.id)}
                              className="inline-flex h-10 min-w-[72px] items-center justify-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-3 text-xs font-bold text-primary hover:bg-primary/20 active:scale-95 transition-all shadow-xs"
                            >
                              <Plus className="size-3.5" />
                              ADD
                            </button>
                          ) : (
                            <div className="inline-flex items-center rounded-xl border border-primary/40 bg-primary/10 shadow-xs">
                              <button
                                onClick={() => updateQuantity(product.id, -1)}
                                aria-label={`Decrease ${product.name} quantity`}
                                title={`Decrease ${product.name} quantity`}
                                className="inline-flex size-10 items-center justify-center text-primary hover:bg-primary/20 active:scale-95 transition-colors rounded-l-xl"
                              >
                                <Minus className="size-4" />
                              </button>
                              <span className="w-7 text-center text-xs font-bold font-mono text-primary">
                                {qty}
                              </span>
                              <button
                                onClick={() => updateQuantity(product.id, 1)}
                                aria-label={`Increase ${product.name} quantity`}
                                title={`Increase ${product.name} quantity`}
                                className="inline-flex size-10 items-center justify-center text-primary hover:bg-primary/20 active:scale-95 transition-colors rounded-r-xl"
                              >
                                <Plus className="size-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          );
        })}

        {shop.categories.length === 0 && (
          <div className="text-center py-16 space-y-2">
            <Store className="size-10 text-muted-foreground mx-auto" />
            <p className="font-semibold">Menu is being set up</p>
            <p className="text-sm text-muted-foreground">Check back soon!</p>
          </div>
        )}

        {shop.subscription?.plan === "FREE" && (
          <div className="pt-8 text-center text-xs text-muted-foreground">
            Powered by DINOVA
          </div>
        )}
      </main>

      {/* Running Session Bill floating bar (only visible if diner has active placed orders on this device) */}
      {placedOrders.length > 0 && !showCheckout && (
        <div className={`fixed left-0 right-0 z-40 p-3 transition-all duration-300 ${
          totalItems > 0 
            ? "bottom-[calc(5rem+env(safe-area-inset-bottom))]" 
            : "bottom-[env(safe-area-inset-bottom)]"
        }`}>
          <div className="max-w-lg mx-auto">
            <a
              href={
                (activeSession?.billToken && `/bill/${encodeURIComponent(activeSession.billToken)}`) ||
                (placedOrders[0]?.billToken && `/bill/${encodeURIComponent(placedOrders[0].billToken)}`) ||
                (placedOrders[0]?.token && `/bill/${encodeURIComponent(placedOrders[0].token)}`) ||
                "#"
              }
              className="w-full flex items-center justify-between rounded-2xl bg-zinc-900/95 dark:bg-zinc-800/95 text-white px-4 py-3 shadow-xl hover:bg-zinc-800 transition-all border border-zinc-700/50 backdrop-blur-sm min-h-[48px] active:scale-[0.99]"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-zinc-300">Your Active Bill:</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-sm">
                <span className="font-bold text-emerald-400">₹{runningBillTotal.toFixed(2)}</span>
                <span className="text-[11px] text-zinc-400 bg-zinc-800 px-2.5 py-1 rounded-lg border border-zinc-700 font-sans font-medium">Preview Bill</span>
              </div>
            </a>
          </div>
        </div>
      )}

      {/* Cart bar */}
      {totalItems > 0 && !showCheckout && (
        <div className="fixed bottom-0 left-0 right-0 z-40 p-3 bg-gradient-to-t from-background via-background/95 to-transparent pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="max-w-lg mx-auto">
            <div className="w-full flex items-center justify-between rounded-2xl bg-primary text-primary-foreground p-2 pl-3 sm:pl-4 shadow-xl border border-primary/20 min-h-[56px] gap-1">
              <button
                onClick={() => setShowCart(!showCart)}
                className="flex items-center gap-3 text-left hover:opacity-90 transition-opacity min-h-[44px] flex-1 py-1"
                aria-label="Toggle cart drawer"
              >
                <div className="relative">
                  <ShoppingCart className="size-5" />
                  <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary-foreground text-primary text-[10px] font-black">
                    {totalItems}
                  </span>
                </div>
                <div>
                  <div className="text-[11px] text-primary-foreground/80 font-medium leading-tight">
                    {totalItems} {totalItems === 1 ? "item" : "items"}
                  </div>
                  <div className="text-base font-bold font-mono tabular-nums leading-tight">
                    ₹{grandTotal.toFixed(2)}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCart(!showCart)}
                  aria-label="View cart items"
                  className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground flex items-center gap-1 transition-colors min-h-[44px]"
                >
                  <span>View</span>
                  <ChevronUp className={`size-4 transition-transform ${showCart ? "rotate-180" : ""}`} />
                </button>

                <button
                  onClick={() => {
                    setShowCart(false);
                    setShowCheckout(true);
                  }}
                  className="h-11 px-3 sm:px-5 rounded-xl bg-primary-foreground text-primary font-bold text-xs sm:text-sm shadow-md hover:bg-primary-foreground/90 transition-all flex items-center gap-1 sm:gap-1.5 hover:scale-[1.02] active:scale-[0.98] shrink-0"
                >
                  <span>Place Order</span>
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50" onClick={() => setShowCart(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="absolute bottom-0 left-0 right-0 max-h-[85vh] sm:max-h-[80vh] overflow-y-auto rounded-t-3xl bg-background border-t shadow-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-lg mx-auto p-3.5 sm:p-5 space-y-4">
              {/* Handle */}
              <div className="flex justify-center">
                <div className="w-12 h-1.5 rounded-full bg-muted-foreground/30" />
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Your Cart ({totalItems})</h2>
                <button
                  onClick={() => setShowCart(false)}
                  aria-label="Close cart"
                  title="Close cart"
                  className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted active:scale-95 transition-colors border border-border/40"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Cart items */}
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center gap-3 rounded-2xl border bg-card p-3.5"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold truncate">{item.name}</h4>
                      <p className="text-xs text-muted-foreground font-mono">
                        ₹{item.price.toFixed(2)} each
                      </p>
                    </div>

                    <div className="inline-flex items-center rounded-xl border bg-muted/30 shadow-xs">
                      <button
                        onClick={() => updateQuantity(item.productId, -1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        title={`Decrease ${item.name} quantity`}
                        className="inline-flex size-10 sm:size-8 items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-colors"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold font-mono">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        title={`Increase ${item.name} quantity`}
                        className="inline-flex size-10 sm:size-8 items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-colors"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold font-mono tabular-nums min-w-fit shrink-0 text-right">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name} from cart`}
                      title={`Remove ${item.name} from cart`}
                      className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 active:scale-95 transition-colors"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-2 border-t pt-3.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold font-mono tabular-nums">₹{subtotal.toFixed(2)}</span>
                </div>
                {taxBreakdown.map((t, i) =>
                  t.amount > 0 ? (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {t.name} ({t.rate})
                      </span>
                      <span className="font-mono tabular-nums">₹{t.amount.toFixed(2)}</span>
                    </div>
                  ) : null
                )}
                <div className="flex justify-between text-base font-bold border-t pt-2.5">
                  <span>Total</span>
                  <span className="font-mono tabular-nums text-primary">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Checkout button */}
              <button
                onClick={() => {
                  setShowCart(false);
                  setShowCheckout(true);
                }}
                className="w-full h-12 rounded-2xl bg-green-600 text-white font-bold text-sm shadow-lg shadow-green-600/25 hover:bg-green-700 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                <Send className="size-4" />
                {opensWhatsApp ? "Proceed to WhatsApp" : "Place order now"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={() => setShowCheckout(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-background border-t sm:border shadow-2xl p-3.5 sm:p-5 md:p-6 space-y-4 max-h-[90vh] overflow-y-auto pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold">Complete your order</h2>
              <button
                onClick={() => setShowCheckout(false)}
                aria-label="Close checkout"
                title="Close checkout"
                className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted active:scale-95 transition-colors border border-border/40"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Order summary */}
            <div className="rounded-2xl bg-muted/50 p-3.5 space-y-1.5 border border-border/40">
              {cart.map((item) => (
                <div key={item.productId} className="flex justify-between text-sm">
                  <span>
                    <span className="font-semibold">{item.quantity}×</span> {item.name}
                  </span>
                  <span className="font-semibold font-mono tabular-nums">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-bold border-t border-border pt-2 mt-2">
                <span>Total</span>
                <span className="font-mono tabular-nums text-primary text-base">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Customer form */}
            <div className="space-y-3.5">
              {shop.requireCustomerName && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Your name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={customerForm.name}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, name: e.target.value })
                    }
                    placeholder="Enter your name"
                    required
                    className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                  />
                </div>
              )}

              {/* Customer Email & OTP Verification */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer Email</label>
                  {emailVerified ? (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="size-3.5" /> Email Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowOtpModal(true)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 min-h-[32px]"
                    >
                      <ShieldCheck className="size-3.5" /> Verify via OTP
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={customerForm.email}
                    onChange={(e) => {
                      setCustomerForm({ ...customerForm, email: e.target.value });
                      setEmailVerified(false);
                    }}
                    placeholder="Enter email address"
                    className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                  />
                </div>
              </div>

              {shop.requirePhone && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Phone Number <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={customerForm.phone}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, phone: e.target.value })
                    }
                    placeholder="Your 10-digit phone number"
                    required
                    className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors font-mono"
                  />
                </div>
              )}

              {shop.requireTableNumber && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Table number <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customerForm.tableNumber}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        tableNumber: e.target.value,
                      })
                    }
                    placeholder="e.g. Table 5"
                    required
                    readOnly={Boolean(searchParams.get("table"))}
                    className="h-11 w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                  />
                  {searchParams.get("table") && (
                    <p className="text-xs text-muted-foreground">
                      Auto-filled from your table QR code.
                    </p>
                  )}
                </div>
              )}

              {shop.requireDeliveryAddress && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Delivery address <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    value={customerForm.deliveryAddress}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        deliveryAddress: e.target.value,
                      })
                    }
                    placeholder="Your complete delivery address"
                    required
                    rows={2}
                    className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none resize-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                  />
                </div>
              )}

              {shop.allowNotes && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Special instructions
                  </label>
                  <textarea
                    value={customerForm.notes}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, notes: e.target.value })
                    }
                    placeholder="Any special requests? (optional)"
                    rows={2}
                    className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2 text-sm outline-none resize-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-colors"
                  />
                </div>
              )}
            </div>

            {/* Send button */}
            <button
              onClick={handleOrder}
              disabled={sending}
              className="w-full h-12 rounded-2xl bg-green-600 text-white font-bold text-sm shadow-lg shadow-green-600/25 hover:bg-green-700 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  {opensWhatsApp ? "Send order via WhatsApp" : "Place order"}
                </>
              )}
            </button>

            <p className="text-center text-xs text-muted-foreground">
              {opensWhatsApp
                ? "You will be redirected to WhatsApp to confirm your order."
                : "Your order will be sent directly to the restaurant dashboard."}
            </p>
          </div>
        </div>
      )}

      {/* Email OTP Verification Modal */}
      <EmailOtpModal
        isOpen={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        initialEmail={customerForm.email}
        shopName={shop.businessName}
        onVerified={(verifiedEmail) => {
          setCustomerForm((prev) => ({ ...prev, email: verifiedEmail }));
          setEmailVerified(true);
        }}
      />

      {/* no-scrollbar styles moved to globals.css */}
    </div>
  );
}
