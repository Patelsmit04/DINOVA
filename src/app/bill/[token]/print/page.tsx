"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { Loader2 } from "lucide-react";

export default function ThermalPrintPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [bill, setBill] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

      // Trigger print automatically after a short delay to allow images to load
      setTimeout(() => {
        window.print();
      }, 500);
    }
    loadBill();
  }, [token]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>Bill not found</p>
      </div>
    );
  }

  const items = bill.consolidated.items || [];
  const taxes = bill.consolidated.taxBreakdown || [];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @page { margin: 0; size: 80mm auto; }
        body { margin: 0; padding: 0; background-color: #fff; color: #000; }
        @media print {
          .no-print { display: none !important; }
        }
      `}} />
      
      {/* Container restricted to 80mm width (approx 302px) */}
      <div className="w-[80mm] mx-auto p-4 font-mono text-[11px] leading-tight text-black bg-white">
        
        {/* Header */}
        <div className="text-center mb-4">
          {bill.shop.logoUrl && (
            <div className="flex justify-center mb-2">
              <img
                src={bill.shop.logoUrl}
                alt="Logo"
                className="size-12 object-contain grayscale"
              />
            </div>
          )}
          <h1 className="font-bold text-base mb-1">{bill.shop.businessName}</h1>
          {bill.shop.address && (
            <p className="whitespace-pre-wrap">{bill.shop.address}</p>
          )}
          {bill.shop.gstNumber && (
            <p className="mt-1">GST: {bill.shop.gstNumber}</p>
          )}
        </div>

        {/* Info Section */}
        <div className="border-y border-dashed py-2 my-2 space-y-1">
          <div className="flex justify-between">
            <span>Bill: {bill.billNumber}</span>
            <span>{new Date(bill.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
          <div className="flex justify-between">
            <span>Table: {bill.tableNumber || "N/A"}</span>
            <span>{new Date(bill.createdAt).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        {/* Items Header */}
        <div className="flex justify-between font-bold border-b border-dashed pb-1 mb-2">
          <span className="flex-1">Item</span>
          <span className="w-8 text-center">Qty</span>
          <span className="w-16 text-right">Amount</span>
        </div>

        {/* Items List */}
        <div className="space-y-1.5 mb-2">
          {items.map((item: any, i: number) => (
            <div key={i} className="flex justify-between items-start">
              <span className="flex-1 pr-1">{item.name}</span>
              <span className="w-8 text-center">{item.quantity}</span>
              <span className="w-16 text-right">{(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-dashed pt-2 space-y-1">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{bill.consolidated.subtotal.toFixed(2)}</span>
          </div>
          
          {taxes.map((tax: any, i: number) => (
            <div key={i} className="flex justify-between text-[10px]">
              <span>{tax.name} ({tax.rate})</span>
              <span>{tax.amount.toFixed(2)}</span>
            </div>
          ))}
          
          <div className="flex justify-between font-bold text-sm border-t border-dashed pt-2 mt-2">
            <span>TOTAL</span>
            <span>Rs. {bill.consolidated.grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 space-y-1">
          <p className="font-bold">THANK YOU FOR VISITING!</p>
          <p className="text-[10px]">Have a great day</p>
        </div>
        
        {/* Print Button (hidden during print) */}
        <div className="mt-8 text-center no-print">
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 bg-black text-white rounded text-sm"
          >
            Print Again
          </button>
        </div>

      </div>
    </>
  );
}
