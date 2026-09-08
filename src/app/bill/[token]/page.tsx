"use client";

import { useEffect, useState, useCallback } from "react";
import { use } from "react";
import { Download, Loader2, BellRing, Smartphone, Copy, Check, ExternalLink, Clock, RefreshCw, XCircle, CheckCircle2, Printer, Receipt } from "lucide-react";
import { toast } from "sonner";

interface BillData {
  id: string;
  token: string;
  billNumber: string;
  paymentStatus: string; // UNPAID, PENDING_VERIFICATION, PAID
  paymentMethod: string | null; // CASH, CARD, ONLINE
  paidAmount: number | null;
  note: string | null;
  createdAt: string;
  tableNumber: string | null;
  consolidated: {
    items: any[];
    subtotal: number;
    discountType?: string | null;
    discountValue?: number;
    discountAmount?: number;
    taxableSubtotal?: number;
    taxBreakdown: any[];
    grandTotal: number;
  };
  shop: {
    slug: string;
    businessName: string;
    logoUrl: string | null;
    address: string | null;
    gstNumber: string | null;
    upiId: string | null;
    paymentQrImageUrl: string | null;
  };
}

function buildUpiUrl(
  scheme: string,
  upiId: string,
  payeeName: string,
  amount: number,
  billNumber: string
): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: `Payment for Bill #${billNumber}`,
  });
  return `${scheme}?${params.toString()}`;
}

export default function BillPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [bill, setBill] = useState<BillData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [sendingPayment, setSendingPayment] = useState(false);
  const [callingStaff, setCallingStaff] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const fetchBill = useCallback(async (silent = false) => {
    try {
      const res = await fetch(`/api/bill/${encodeURIComponent(token)}?_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Pragma": "no-cache",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
      if (!res.ok) {
        if (!silent) {
          setFetchError(true);
        }
        return false;
      }
      const data = await res.json();
      setBill(data);
      setFetchError(false);
      return true;
    } catch (e) {
      console.error(e);
      if (!silent) setFetchError(true);
      return false;
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let isMounted = true;
    let attempts = 0;

    async function initialLoad() {
      const success = await fetchBill(false);
      if (!success && attempts < 4 && isMounted) {
        attempts++;
        setRetryCount(attempts);
        setTimeout(initialLoad, 1200 * attempts);
      }
    }

    initialLoad();

    // Background keep-alive poll every 3.5s ensures bill loads when created
    const pollInterval = setInterval(() => {
      fetchBill(true);
    }, 3500);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [fetchBill]);

  // Auto-poll bill status every 3s if pending verification
  useEffect(() => {
    if (bill?.paymentStatus === "PENDING_VERIFICATION") {
      const interval = setInterval(() => {
        fetchBill(true);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [bill?.paymentStatus, fetchBill]);

  const handleCallStaff = async () => {
    if (!bill?.tableNumber) {
      toast.error("Please enter a table number first to call staff.");
      return;
    }

    setCallingStaff(true);
    try {
      const res = await fetch(`/api/shop/${bill.shop.slug}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "CALL_STAFF", tableNumber: bill.tableNumber }),
      });
      if (!res.ok) throw new Error();
      toast.success("Staff has been notified and will be with you shortly.");
    } catch {
      toast.error("Failed to notify staff.");
    } finally {
      setCallingStaff(false);
    }
  };

  async function handlePaymentIntent(method: string, action?: string) {
    if (!bill || sendingPayment) return;
    setSendingPayment(true);
    try {
      const res = await fetch(`/api/bill/${token}/payment-intent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: method, action }),
      });
      const data = await res.json();
      if (res.ok && data.bill) {
        setBill({ ...bill, paymentStatus: data.bill.paymentStatus, paymentMethod: data.bill.paymentMethod });
        if (action === "CLAIM_PAID") {
          toast.success("Payment claimed! Restaurant staff notified for verification.");
        } else if (action === "CANCEL_PAYMENT") {
          toast.info("Payment canceled. You can try again or choose another payment method.");
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to process payment request.");
    } finally {
      setSendingPayment(false);
    }
  }

  function handleUpiPayment(scheme: string) {
    if (!bill?.shop.upiId) {
      toast.error("UPI payment is not configured for this restaurant.");
      return;
    }
    const url = buildUpiUrl(
      scheme,
      bill.shop.upiId,
      bill.shop.businessName,
      bill.consolidated.grandTotal,
      bill.billNumber
    );
    window.location.href = url;
  }

  async function handleCopyUpi() {
    if (!bill?.shop.upiId) return;
    try {
      await navigator.clipboard.writeText(bill.shop.upiId);
      setCopiedUpi(true);
      toast.success("UPI ID copied!");
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = bill.shop.upiId;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopiedUpi(true);
      toast.success("UPI ID copied!");
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/20">
        <div className="text-center space-y-3">
          <Loader2 className="size-8 animate-spin text-primary mx-auto" />
          <p className="text-xs text-muted-foreground font-medium">
            {retryCount > 0 ? `Preparing your bill details... (Attempt ${retryCount}/4)` : "Loading bill invoice..."}
          </p>
        </div>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-muted/20 text-center">
        <div className="max-w-sm rounded-3xl border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="size-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Receipt className="size-6" />
          </div>
          <div>
            <h2 className="font-bold text-base text-foreground">Bill Not Found Yet</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {fetchError
                ? "We couldn't load your bill invoice just yet. If you recently placed an order, please tap Retry."
                : "No active bill found for this token."}
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => {
                setLoading(true);
                setFetchError(false);
                fetchBill(false);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-sm active:scale-95"
            >
              <RefreshCw className="size-3.5" />
              <span>Retry Bill</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const items = bill.consolidated.items || [];
  const taxes = bill.consolidated.taxBreakdown || [];

  return (
    <div className="min-h-screen bg-muted/30 py-4 sm:py-6 md:py-8 px-2.5 sm:px-3 md:px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] overflow-x-hidden">
      <div className="mx-auto max-w-xl rounded-3xl border bg-card p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5 shadow-sm">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3 border-b pb-5">
          {bill.shop.logoUrl && (
            <img
              src={bill.shop.logoUrl}
              alt={bill.shop.businessName}
              className="size-16 rounded-full object-cover border bg-muted shadow-sm shrink-0"
            />
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{bill.shop.businessName}</h1>
            {bill.shop.address && <p className="text-xs text-muted-foreground mt-1">{bill.shop.address}</p>}
            {bill.shop.gstNumber && <p className="text-xs text-muted-foreground mt-0.5 font-mono">GSTIN: {bill.shop.gstNumber}</p>}
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-5">
          <div className="text-sm space-y-1">
            <p className="text-muted-foreground">Invoice: <span className="font-semibold text-foreground font-mono">#{bill.billNumber}</span></p>
            <p className="text-muted-foreground flex items-center gap-1.5">
              Status: 
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                bill.paymentStatus === "PAID" 
                  ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400" 
                  : bill.paymentStatus === "PENDING_VERIFICATION"
                  ? "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 animate-pulse"
                  : "bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400"
              }`}>
                {bill.paymentStatus === "PENDING_VERIFICATION" ? "PENDING VERIFICATION" : bill.paymentStatus}
              </span>
            </p>
            <p className="text-muted-foreground font-medium">{bill.tableNumber ? `Table ${bill.tableNumber}` : "Direct Order"}</p>
            <p className="text-muted-foreground text-xs">Date: {new Date(bill.createdAt).toLocaleString("en-IN")}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={() => window.open(`/bill/${token}/print`, "_blank")}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border bg-card px-3.5 text-xs font-bold text-foreground shadow-xs hover:bg-muted active:scale-95 transition-all min-h-[44px]"
              title="Print Thermal 80mm/58mm Receipt"
            >
              <Printer className="size-3.5" />
              <span>Print Receipt</span>
            </button>
            <a
              href={`/api/bill/${token}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-primary text-primary-foreground px-3.5 text-xs font-bold shadow-md hover:bg-primary/90 active:scale-95 transition-all min-h-[44px]"
            >
              <Download className="size-3.5" />
              <span>PDF</span>
            </a>
          </div>
        </div>

        {/* Item Table */}
        <div className="rounded-2xl border overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase font-semibold">
              <tr>
                <th className="text-left px-3.5 py-2.5 font-semibold">Item</th>
                <th className="text-right px-3.5 py-2.5 font-semibold">Qty</th>
                <th className="text-right px-3.5 py-2.5 font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((item, i) => (
                <tr key={i} className="hover:bg-muted/20 transition-colors">
                  <td className="px-3 sm:px-3.5 py-2.5 font-medium max-w-[140px] sm:max-w-none truncate">{item.name}</td>
                  <td className="px-3 sm:px-3.5 py-2.5 text-right font-mono">{item.quantity}</td>
                  <td className="px-3 sm:px-3.5 py-2.5 text-right font-mono font-semibold whitespace-nowrap">₹{(item.quantity * item.price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="space-y-1.5 text-sm p-1">
          <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span className="font-mono">₹{bill.consolidated.subtotal.toFixed(2)}</span></div>
          {Boolean(bill.consolidated.discountAmount && bill.consolidated.discountAmount > 0) && (
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
              <span>
                Discount {bill.consolidated.discountType === "PERCENTAGE" ? `(${bill.consolidated.discountValue}%)` : ""}
              </span>
              <span className="font-mono">-₹{Number(bill.consolidated.discountAmount).toFixed(2)}</span>
            </div>
          )}
          {taxes.map((tax: { name: string; amount: number; rate: string }, idx: number) => (
            <div key={idx} className="flex justify-between text-muted-foreground"><span>{tax.name} ({tax.rate})</span><span className="font-mono">₹{tax.amount.toFixed(2)}</span></div>
          ))}
          <div className="flex justify-between font-bold border-t pt-2 text-base text-foreground"><span>Grand Total</span><span className="font-mono text-primary">₹{bill.consolidated.grandTotal.toFixed(2)}</span></div>
        </div>

        {/* Status: PAID */}
        {bill.paymentStatus === "PAID" && (
          <div className="rounded-3xl border border-emerald-500/30 p-6 bg-emerald-500/10 text-center space-y-2.5 shadow-xs">
            <div className="inline-flex items-center justify-center size-14 rounded-2xl bg-emerald-500/20 text-emerald-600 mb-1">
              <CheckCircle2 className="size-7" />
            </div>
            <h3 className="font-bold text-lg text-emerald-700 dark:text-emerald-400">Payment Verified & Successful!</h3>
            <p className="text-sm text-emerald-600/90 dark:text-emerald-400/90">
              Thank you for dining with us! We hope to see you again soon.
            </p>
            {bill.paymentMethod && (
              <p className="text-xs text-emerald-700/80 font-medium pt-1">
                Paid via: <span className="font-semibold uppercase font-mono">{bill.paymentMethod}</span>
              </p>
            )}

            <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
              <button
                onClick={() => window.open(`/bill/${token}/print`, "_blank")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-700 active:scale-95 transition-all min-h-[40px]"
              >
                <Printer className="size-3.5" />
                <span>Print Official Receipt</span>
              </button>
            </div>
          </div>
        )}

        {/* Status: PENDING_VERIFICATION */}
        {bill.paymentStatus === "PENDING_VERIFICATION" && (
          <div className="rounded-3xl border border-amber-500/30 p-6 bg-amber-500/10 text-center space-y-3.5 shadow-xs">
            <div className="inline-flex items-center justify-center size-14 rounded-2xl bg-amber-500/20 text-amber-600 mb-1">
              <Clock className="size-7 animate-spin" />
            </div>
            <div>
              <h3 className="font-bold text-base text-amber-800 dark:text-amber-300">⏳ Payment Pending Verification</h3>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 leading-relaxed max-w-md mx-auto">
                Staff has been notified to verify your payment of <span className="font-bold font-mono">₹{bill.consolidated.grandTotal.toFixed(2)}</span> {bill.tableNumber ? `for Table ${bill.tableNumber}` : ""}.
                This page will update automatically once confirmed.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                onClick={() => fetchBill()}
                disabled={sendingPayment}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted active:scale-95 transition-all min-h-[44px]"
              >
                <RefreshCw className="size-3.5" />
                Refresh Status
              </button>
              <button
                onClick={() => handlePaymentIntent(bill.paymentMethod || "ONLINE", "CANCEL_PAYMENT")}
                disabled={sendingPayment}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 text-red-600 dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-400 px-4 py-2.5 text-xs font-bold hover:bg-red-100 active:scale-95 transition-all min-h-[44px]"
              >
                <XCircle className="size-3.5" />
                Cancel / Change Method
              </button>
            </div>
          </div>
        )}

        {/* Status: UNPAID - Select Payment Method */}
        {bill.paymentStatus === "UNPAID" && (
          <div className="rounded-3xl border p-4 sm:p-5 bg-card shadow-sm space-y-4">
            {!showPaymentOptions && !bill.paymentMethod ? (
              <button
                onClick={() => setShowPaymentOptions(true)}
                className="w-full rounded-2xl bg-primary px-4 py-3.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 active:scale-95 transition-all shadow-md min-h-[48px]"
              >
                Ready to Pay?
              </button>
            ) : (
              <div className="space-y-3">
                <h3 className="font-bold text-sm text-foreground">Select Payment Method</h3>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {["CASH", "CARD", "ONLINE"].map((method) => (
                    <button
                      key={method}
                      onClick={() => handlePaymentIntent(method)}
                      disabled={sendingPayment}
                      className={`rounded-2xl border px-3 py-3 text-xs font-bold transition-all min-h-[48px] active:scale-95 ${
                        bill.paymentMethod === method
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-muted hover:bg-muted/80 text-foreground"
                      } ${sendingPayment ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      {method === "ONLINE" ? "UPI / ONLINE" : method}
                    </button>
                  ))}
                </div>
                {bill.paymentMethod === "ONLINE" ? (
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    Pay ₹{bill.consolidated.grandTotal.toFixed(2)} using your favorite UPI app or scan the QR code below.
                  </p>
                ) : bill.paymentMethod ? (
                  <p className="text-xs text-muted-foreground text-center pt-2 leading-relaxed">
                    A notification has been sent to the counter. Staff will come shortly to collect your {bill.paymentMethod === "CARD" ? "card payment with the POS machine" : "cash payment"}.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        )}

        {/* UPI Multi-App Deep Link Section */}
        {bill.paymentMethod === "ONLINE" && bill.paymentStatus === "UNPAID" && (
          <div className="rounded-3xl border border-border/60 overflow-hidden shadow-sm">
            {/* Header with amount */}
            <div className="bg-card border-b border-border/60 p-5 text-center">
              <div className="flex items-center justify-center gap-2 mb-1.5 text-foreground">
                <Smartphone className="size-5 text-primary" />
                <h3 className="font-bold text-base">Pay with UPI</h3>
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-mono">
                ₹{bill.consolidated.grandTotal.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground mt-1 font-mono">Bill #{bill.billNumber}</p>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {bill.shop.upiId ? (
                <>
                  {/* Dedicated Quick-Launch UPI App Grid */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-center">
                      Select Your UPI App
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleUpiPayment("gpay://upi/pay")}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-muted/30 hover:bg-muted p-3 text-xs font-bold text-foreground transition-all min-h-[44px] active:scale-95"
                      >
                        <span className="text-blue-500 font-black">G</span>Pay
                      </button>
                      <button
                        onClick={() => handleUpiPayment("phonepe://pay")}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-muted/30 hover:bg-muted p-3 text-xs font-bold text-foreground transition-all min-h-[44px] active:scale-95"
                      >
                        <span className="text-purple-500 font-black">Pe</span>PhonePe
                      </button>
                      <button
                        onClick={() => handleUpiPayment("paytmmp://pay")}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-muted/30 hover:bg-muted p-3 text-xs font-bold text-foreground transition-all min-h-[44px] active:scale-95"
                      >
                        <span className="text-sky-500 font-black">P</span>Paytm
                      </button>
                      <button
                        onClick={() => handleUpiPayment("credpay://pay")}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-muted/30 hover:bg-muted p-3 text-xs font-bold text-foreground transition-all min-h-[44px] active:scale-95"
                      >
                        <span className="text-emerald-500 font-black">C</span>CRED
                      </button>
                    </div>
                  </div>

                  {/* Primary: Pay with Any UPI App */}
                  <button
                    onClick={() => handleUpiPayment("upi://pay")}
                    className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-primary text-primary-foreground px-4 py-3.5 text-sm font-bold shadow-md hover:bg-primary/90 hover:scale-[1.01] active:scale-[0.98] transition-all min-h-[48px]"
                  >
                    <ExternalLink className="size-4" />
                    Pay ₹{bill.consolidated.grandTotal.toFixed(2)} with Any UPI App
                  </button>

                  {/* UPI ID with Copy */}
                  <div className="flex items-center justify-between rounded-2xl border bg-muted/50 px-4 py-2.5 min-h-[48px]">
                    <div className="min-w-0">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">UPI ID</p>
                      <p className="text-sm font-mono font-semibold text-foreground truncate">{bill.shop.upiId}</p>
                    </div>
                    <button
                      onClick={handleCopyUpi}
                      className="shrink-0 ml-3 inline-flex items-center gap-1.5 rounded-xl border bg-card px-3 py-2 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors min-h-[38px] active:scale-95"
                    >
                      {copiedUpi ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                      {copiedUpi ? "Copied" : "Copy"}
                    </button>
                  </div>

                  {/* QR Code directly visible below UPI ID */}
                  {bill.shop.paymentQrImageUrl && (
                    <div className="flex justify-center py-1">
                      <div className="p-3.5 bg-white rounded-3xl border shadow-sm flex flex-col items-center">
                        <img
                          src={bill.shop.paymentQrImageUrl}
                          alt="Payment QR"
                          className="size-44 sm:size-52 object-contain rounded-2xl"
                        />
                      </div>
                    </div>
                  )}

                  {/* Two Customer Action Buttons: I've Paid & Cancel/Failed */}
                  <div className="pt-2 space-y-2.5">
                    <button
                      onClick={() => handlePaymentIntent("ONLINE", "CLAIM_PAID")}
                      disabled={sendingPayment}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-white px-4 py-3.5 text-sm font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-700 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]"
                    >
                      {sendingPayment ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Check className="size-4" />
                      )}
                      I&apos;ve Paid ₹{bill.consolidated.grandTotal.toFixed(2)}
                    </button>

                    <button
                      onClick={() => handlePaymentIntent("ONLINE", "CANCEL_PAYMENT")}
                      disabled={sendingPayment}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl border border-muted-foreground/30 bg-background text-muted-foreground px-4 py-3 text-xs font-semibold hover:bg-muted hover:text-foreground transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[44px] active:scale-95"
                    >
                      <XCircle className="size-3.5" />
                      Cancel / Payment Failed
                    </button>
                  </div>

                  <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                    Amount is pre-filled in your UPI app. Once completed, tap <span className="font-semibold text-foreground">&quot;I&apos;ve Paid&quot;</span> so staff can verify.
                  </p>
                </>
              ) : (
                /* No UPI ID configured */
                <div className="text-center py-6">
                  <div className="inline-flex items-center justify-center size-12 rounded-2xl bg-amber-500/10 mb-3">
                    <Smartphone className="size-5 text-amber-600" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">UPI Not Configured</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                    This restaurant hasn&apos;t set up UPI payments yet. Please pay via Cash or Card.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Call Staff Button */}
      <div className="mx-auto max-w-md mt-6 print:hidden">
        <button
          onClick={handleCallStaff}
          disabled={callingStaff}
          className="w-full flex items-center justify-center gap-2.5 rounded-2xl border bg-card p-4 font-bold text-muted-foreground hover:bg-muted/50 hover:text-foreground active:scale-[0.99] transition-all shadow-sm disabled:opacity-50 min-h-[52px]"
        >
          {callingStaff ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <BellRing className="size-5" />
          )}
          <span>Call Staff for Assistance</span>
        </button>
      </div>
    </div>
  );
}
