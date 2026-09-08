"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { Loader2, Printer, ArrowLeft } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function ThermalPrintPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [bill, setBill] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paperWidth, setPaperWidth] = useState<"80mm" | "58mm">("80mm");

  useEffect(() => {
    async function loadBill() {
      const res = await fetch(`/api/bill/${token}`);
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      setBill(data);
      setLoading(false);

      // Trigger print automatically after images/fonts settle
      setTimeout(() => {
        window.print();
      }, 600);
    }
    loadBill();
  }, [token]);

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Preparing thermal receipt...</p>
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3">
        <p className="text-base font-bold text-foreground">Bill not found</p>
        <button
          onClick={() => window.close()}
          className="text-xs text-primary underline"
        >
          Close window
        </button>
      </div>
    );
  }

  const items = bill.consolidated?.items || [];
  const taxes = bill.consolidated?.taxBreakdown || [];
  const subtotal = bill.consolidated?.subtotal || 0;
  const grandTotal = bill.consolidated?.grandTotal || 0;

  // Generate UPI string for printable payment QR code if shop has UPI configured
  const upiId = bill.shop?.upiId;
  const payeeName = bill.shop?.businessName || "Restaurant";
  const upiUrl = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Bill ${bill.billNumber}`)}`
    : null;

  return (
    <div className="min-h-screen bg-slate-100 py-6 print:py-0 print:bg-white text-black">
      {/* Top Floating Print Controls (Hidden during physical print) */}
      <div className="no-print mx-auto max-w-sm mb-4 px-4 flex items-center justify-between gap-2">
        <button
          onClick={() => window.history.length > 1 ? window.history.back() : window.close()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border shadow-sm text-xs font-semibold hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="size-3.5" /> Back
        </button>

        <div className="flex items-center gap-1 bg-white border p-1 rounded-xl shadow-sm text-xs">
          <button
            onClick={() => setPaperWidth("80mm")}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
              paperWidth === "80mm" ? "bg-black text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            80mm
          </button>
          <button
            onClick={() => setPaperWidth("58mm")}
            className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
              paperWidth === "58mm" ? "bg-black text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            58mm
          </button>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white shadow-md text-xs font-bold hover:bg-slate-800 active:scale-95 transition-all"
        >
          <Printer className="size-3.5" /> Print
        </button>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          margin: 0;
          size: ${paperWidth === "58mm" ? "58mm" : "80mm"} auto;
        }
        @media print {
          .no-print { display: none !important; }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background-color: #fff !important;
            color: #000 !important;
          }
        }
      `}} />
      
      {/* Receipt Paper Simulation */}
      <div className={`mx-auto bg-white p-3.5 sm:p-5 font-mono text-[11px] leading-tight text-black shadow-lg print:shadow-none border print:border-none rounded-2xl print:rounded-none ${
        paperWidth === "58mm" ? "w-[58mm] text-[9.5px]" : "w-[80mm]"
      }`}>
        
        {/* Header */}
        <div className="text-center mb-3">
          {bill.shop?.logoUrl && (
            <div className="flex justify-center mb-1.5">
              <img
                src={bill.shop.logoUrl}
                alt="Logo"
                className="size-10 object-contain grayscale"
              />
            </div>
          )}
          <h1 className="font-bold text-sm sm:text-base leading-tight uppercase tracking-tight">{bill.shop?.businessName}</h1>
          {bill.shop?.address && (
            <p className="whitespace-pre-wrap text-[10px] text-slate-700 mt-0.5">{bill.shop.address}</p>
          )}
          {bill.shop?.phoneNumber && (
            <p className="text-[10px] text-slate-700">Phone: {bill.shop.phoneNumber}</p>
          )}
          {bill.shop?.gstNumber && (
            <p className="mt-0.5 text-[10px] font-semibold">GSTIN: {bill.shop.gstNumber}</p>
          )}
        </div>

        {/* Info Section */}
        <div className="border-y border-dashed border-black/80 py-1.5 my-2 space-y-0.5 text-[10.5px]">
          <div className="flex justify-between">
            <span className="font-bold">Bill: {bill.billNumber}</span>
            <span>{new Date(bill.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold">Table: {bill.tableNumber ? `Table ${bill.tableNumber}` : "Direct/Takeaway"}</span>
            <span>{new Date(bill.createdAt).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-800">
            <span>Status: <strong className="uppercase">{bill.paymentStatus}</strong></span>
            {bill.paymentMethod && <span>Method: {bill.paymentMethod}</span>}
          </div>
        </div>

        {/* Items Header */}
        <div className="flex justify-between font-bold border-b border-dashed border-black/80 pb-1 mb-1.5">
          <span className="flex-1">ITEM</span>
          <span className="w-7 text-center">QTY</span>
          <span className="w-14 text-right">AMT</span>
        </div>

        {/* Items List */}
        <div className="space-y-1 mb-2">
          {items.map((item: any, i: number) => (
            <div key={i} className="flex justify-between items-start">
              <span className="flex-1 pr-1 font-medium">{item.name}</span>
              <span className="w-7 text-center font-bold">{item.quantity}</span>
              <span className="w-14 text-right">{(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-dashed border-black/80 pt-1.5 space-y-0.5">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>
          
          {bill.consolidated?.discountAmount > 0 && (
            <div className="flex justify-between font-medium">
              <span>
                Discount {bill.consolidated?.discountType === "PERCENTAGE" ? `(${bill.consolidated?.discountValue}%)` : ""}
              </span>
              <span>-₹{Number(bill.consolidated.discountAmount).toFixed(2)}</span>
            </div>
          )}

          {taxes.map((tax: any, i: number) => (
            <div key={i} className="flex justify-between text-[10px] text-slate-800">
              <span>{tax.name} ({tax.rate})</span>
              <span>₹{tax.amount.toFixed(2)}</span>
            </div>
          ))}
          
          <div className="flex justify-between font-black text-xs sm:text-sm border-t border-dashed border-black/80 pt-1.5 mt-1">
            <span>GRAND TOTAL</span>
            <span>₹{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Optional UPI Payment QR Code printed directly on receipt */}
        {upiUrl && bill.paymentStatus !== "PAID" && (
          <div className="mt-3 text-center border-t border-dashed border-black/80 pt-2 space-y-1">
            <p className="text-[10px] font-bold">SCAN TO PAY VIA ANY UPI APP</p>
            <div className="flex justify-center py-1">
              <QRCodeSVG
                value={upiUrl}
                size={paperWidth === "58mm" ? 90 : 110}
                level="M"
                bgColor="#ffffff"
                fgColor="#000000"
              />
            </div>
            <p className="text-[9px] font-semibold">{upiId}</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-4 border-t border-dashed border-black/80 pt-2 space-y-0.5">
          <p className="font-bold text-[10.5px]">THANK YOU FOR DINING WITH US!</p>
          <p className="text-[9px] text-slate-700">Powered by Dinova POS</p>
        </div>
      </div>
    </div>
  );
}
