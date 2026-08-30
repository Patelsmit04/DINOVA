"use client";

import { useState, useEffect } from "react";
import { Loader2, X, Search, ShoppingCart, Trash2, Plus, Minus, Tag } from "lucide-react";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  price: number;
  category: { name: string };
}

interface CartItem extends Product {
  quantity: number;
}

interface ManualOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ManualOrderModal({ isOpen, onClose, onSuccess }: ManualOrderModalProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("Walk-in");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [orderType, setOrderType] = useState("DINE_IN");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [discountType, setDiscountType] = useState<"NONE" | "PERCENTAGE" | "FLAT">("NONE");
  const [discountValue, setDiscountValue] = useState("");
  const [notes, setNotes] = useState("");

  const paymentMethods = ["Cash", "UPI", "Card", "Online", "Pending"];

  useEffect(() => {
    if (isOpen) {
      fetchProducts();
      // Reset form
      setCart([]);
      setCustomerName("Walk-in");
      setCustomerPhone("");
      setTableNumber("");
      setOrderType("DINE_IN");
      setPaymentMethod("Cash");
      setDiscountType("NONE");
      setDiscountValue("");
      setNotes("");
      setSearchQuery("");
    }
  }, [isOpen]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discountAmount = 0;
  const parsedDiscount = parseFloat(discountValue);
  if (!isNaN(parsedDiscount) && parsedDiscount > 0) {
    if (discountType === "PERCENTAGE") {
      discountAmount = subtotal * (parsedDiscount / 100);
    } else if (discountType === "FLAT") {
      discountAmount = parsedDiscount;
    }
  }
  discountAmount = Math.min(discountAmount, subtotal);
  const total = subtotal - discountAmount;

  const handleSubmit = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/orders/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map(item => ({
            productId: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
          })),
          customerName,
          customerPhone,
          tableNumber,
          paymentMethod: paymentMethod.toUpperCase(),
          discountValue: parsedDiscount || 0,
          discountType,
          notes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create order");
      }

      toast.success("Order created successfully!");
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="w-full max-w-xl h-full bg-background flex flex-col shadow-2xl animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b">
          <h2 className="text-xl font-bold">Create Manual Order</h2>
          <button
            onClick={onClose}
            aria-label="Close manual order modal"
            className="size-9 flex items-center justify-center hover:bg-muted rounded-xl transition-colors border border-border/40 active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          
          {/* Product Search */}
          <div className="p-4 border-b sticky top-0 bg-background z-10">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-muted/50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm min-h-[44px]"
              />
            </div>
          </div>

          {/* Product List */}
          <div className="p-2 max-h-48 overflow-y-auto border-b bg-muted/20">
            {loading ? (
              <div className="flex justify-center p-4">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center p-4 text-sm text-muted-foreground">
                No products found
              </div>
            ) : (
              <div className="grid gap-1">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-2 hover:bg-background rounded-xl border border-transparent hover:border-border transition-colors">
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">₹{product.price.toFixed(2)} • {product.category.name}</p>
                    </div>
                    <button
                      onClick={() => addToCart(product)}
                      className="px-3.5 py-2 bg-primary/10 text-primary text-xs font-bold rounded-xl hover:bg-primary/20 transition-all min-h-[36px] active:scale-95"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart */}
          <div className="p-4 border-b">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <ShoppingCart className="size-4" />
              Cart Items ({cart.reduce((a, b) => a + b.quantity, 0)})
            </h3>
            {cart.length === 0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground bg-muted/30 rounded-2xl border border-dashed">
                <ShoppingCart className="size-8 mx-auto mb-2 opacity-20" />
                No items added
              </div>
            ) : (
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-muted/30 rounded-2xl border gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">₹{(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 bg-background border rounded-xl p-1 shadow-xs">
                        <button 
                          onClick={() => updateQuantity(item.id, -1)} 
                          aria-label={`Decrease ${item.name} quantity`}
                          className="size-8 flex items-center justify-center hover:bg-muted rounded-lg active:scale-95 transition-colors"
                        >
                          {item.quantity === 1 ? <Trash2 className="size-3.5 text-destructive" /> : <Minus className="size-3.5" />}
                        </button>
                        <span className="w-6 text-center text-xs font-bold font-mono">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, 1)} 
                          aria-label={`Increase ${item.name} quantity`}
                          className="size-8 flex items-center justify-center hover:bg-muted rounded-lg active:scale-95 transition-colors"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer & Table details */}
          <div className="p-4 space-y-4">
            <h3 className="font-semibold text-sm">Order Details</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer Name</label>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Optional"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-transparent border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone Number</label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="Optional"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-transparent border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[44px] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Table Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 5"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="w-full px-3.5 py-2 bg-transparent border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order Type</label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value)}
                  className="w-full px-3.5 py-2 bg-transparent border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[44px]"
                >
                  <option value="DINE_IN" className="bg-background">Dine In</option>
                  <option value="TAKEAWAY" className="bg-background">Takeaway</option>
                  <option value="DELIVERY" className="bg-background">Delivery</option>
                </select>
              </div>
            </div>

            {/* Discounts */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Apply Discount</label>
              <div className="flex gap-2">
                <div className="flex bg-muted/50 p-1 border rounded-xl">
                  {(["NONE", "PERCENTAGE", "FLAT"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDiscountType(type)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[36px] ${
                        discountType === type
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {type === "NONE" ? "None" : type === "PERCENTAGE" ? "%" : "₹ Flat"}
                    </button>
                  ))}
                </div>
                {discountType !== "NONE" && (
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="Value"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="flex-1 w-24 px-3.5 py-2 bg-transparent border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono min-h-[44px]"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order Notes</label>
              <textarea
                placeholder="Any special instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-3.5 py-2 bg-transparent border rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t bg-card mt-auto space-y-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex justify-between items-center text-sm font-medium text-muted-foreground px-2">
            <span>Subtotal</span>
            <span className="font-mono">₹{subtotal.toFixed(2)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between items-center text-sm font-medium text-destructive px-2">
              <span>Discount</span>
              <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between items-center text-lg font-bold px-2">
            <span>Total</span>
            <span className="text-primary font-mono">₹{total.toFixed(2)}</span>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl border bg-background font-semibold text-sm hover:bg-muted transition-colors min-h-[48px]"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || cart.length === 0}
              className="flex-[2] py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center min-h-[48px]"
            >
              {submitting ? <Loader2 className="size-5 animate-spin" /> : "Create Order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
