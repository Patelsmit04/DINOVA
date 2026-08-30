"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import {
  Download,
  Loader2,
  Plus,
  Minus,
  Printer,
  Archive,
  ExternalLink,
} from "lucide-react";
import JSZip from "jszip";

interface ShopSettings {
  businessName: string;
  numberOfTables: number;
}

export default function QRPage() {
  const [slug, setSlug] = useState<string | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingTables, setSavingTables] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [maxTables, setMaxTables] = useState<number>(10);
  const [currentPlan, setCurrentPlan] = useState<string>("STARTER");

  const fetchShop = useCallback(async () => {
    try {
      const [settingsRes, meRes, subRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/auth/me"),
        fetch("/api/subscription"),
      ]);

      if (!settingsRes.ok || !meRes.ok) throw new Error();

      const settingsData = await settingsRes.json();
      const meData = await meRes.json();
      const subData = await subRes.json().catch(() => ({}));

      setSettings({
        businessName: settingsData.businessName,
        numberOfTables: Math.max(1, Number(settingsData.numberOfTables || 1)),
      });
      setSlug(meData.slug);

      if (subData?.info) {
        setMaxTables(subData.info.maxTables ?? 10);
        setCurrentPlan(subData.info.plan ?? "Starter");
      }
    } catch {
      toast.error("Failed to load shop data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  async function persistTableCount(nextCount: number) {
    if (!settings) return;

    if (nextCount > maxTables) {
      toast.error(`Table limit reached! Your current plan allows up to ${maxTables} tables. Please upgrade your plan in Billing.`);
      return;
    }

    setSavingTables(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numberOfTables: nextCount }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Unable to update tables");
      }

      setSettings({ ...settings, numberOfTables: nextCount });
      toast.success(`Table count updated to ${nextCount}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update table count");
    } finally {
      setSavingTables(false);
    }
  }

  function makeTableUrl(tableNumber: number) {
    if (!slug || typeof window === "undefined") return "";
    return `${window.location.origin}/order/${slug}?table=${tableNumber}`;
  }

  async function svgToPngDataUrl(
    svgElement: SVGElement,
    businessName: string,
    tableNumber: number
  ): Promise<string> {
    if (typeof document !== "undefined" && document.fonts) {
      await document.fonts.ready;
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");

    const size = 1024;
    canvas.width = size;
    canvas.height = size + 250;

    // Pure white canvas background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top text: "Scan for order & menu" in QR card slab-serif font
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 52px Bitter, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Scan for order & menu", size / 2, 90);

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(svgBlob);

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Unable to render QR"));
      img.src = blobUrl;
    });

    const qrY = 130;
    const qrSize = 780;
    ctx.drawImage(img, (size - qrSize) / 2, qrY, qrSize, qrSize);

    // Bottom line 1: Restaurant Name
    ctx.font = "bold 44px Bitter, Georgia, serif";
    ctx.fillStyle = "#0f172a";
    ctx.fillText(businessName, size / 2, qrY + qrSize + 65);

    // Bottom line 2: Table Number below Restaurant Name
    ctx.font = "600 36px Bitter, Georgia, serif";
    ctx.fillStyle = "#475569";
    ctx.fillText(`Table ${tableNumber}`, size / 2, qrY + qrSize + 115);

    URL.revokeObjectURL(blobUrl);
    return canvas.toDataURL("image/png");
  }

  async function handleDownloadSingle(tableNumber: number) {
    const svg = wrapperRef.current?.querySelector(`#table-qr-${tableNumber} svg`);
    if (!svg) return;

    try {
      const png = await svgToPngDataUrl(
        svg as SVGElement,
        settings?.businessName || "DINOVA",
        tableNumber
      );
      const link = document.createElement("a");
      link.download = `${slug}-table-${tableNumber}.png`;
      link.href = png;
      link.click();
      toast.success(`Downloaded Table ${tableNumber}`);
    } catch {
      toast.error("Failed to download QR");
    }
  }

  async function handleDownloadZip() {
    if (!settings) return;
    const zip = new JSZip();

    try {
      for (let table = 1; table <= settings.numberOfTables; table += 1) {
        const svg = wrapperRef.current?.querySelector(`#table-qr-${table} svg`);
        if (!svg) continue;

        const png = await svgToPngDataUrl(
          svg as SVGElement,
          settings.businessName,
          table
        );
        const base64 = png.split(",")[1];
        zip.file(`table-${table}.png`, base64, { base64: true });
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slug}-table-qrs.zip`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded all table QRs as ZIP");
    } catch {
      toast.error("Failed to generate ZIP");
    }
  }

  function handlePrint() {
    window.print();
  }

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6" ref={wrapperRef}>
      <div className="text-center print:hidden">
        <h1 className="text-2xl font-bold tracking-tight">Table QR Codes</h1>
        <p className="text-muted-foreground mt-1">
          Each table gets a unique QR that auto-fills the table number.
        </p>
      </div>

      <div className="rounded-2xl border bg-card p-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Number of tables</p>
            <p className="text-lg font-semibold">{settings.numberOfTables}</p>
          </div>

          <div className="inline-flex items-center rounded-lg border">
            <button
              onClick={() => persistTableCount(Math.max(1, settings.numberOfTables - 1))}
              disabled={savingTables || settings.numberOfTables <= 1}
              className="inline-flex h-11 w-11 items-center justify-center disabled:opacity-50 hover:bg-muted active:scale-95 transition-all"
              aria-label="Decrease tables"
            >
              <Minus className="size-4" />
            </button>
            <div className="px-3 text-sm font-bold font-mono tabular-nums">{settings.numberOfTables}</div>
            <button
              onClick={() => persistTableCount(settings.numberOfTables + 1)}
              disabled={savingTables}
              className="inline-flex h-11 w-11 items-center justify-center disabled:opacity-50 hover:bg-muted active:scale-95 transition-all"
              aria-label="Increase tables"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={handleDownloadZip}
            className="h-11 inline-flex items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-md hover:bg-primary/90 active:scale-95 transition-all min-h-[44px]"
          >
            <Archive className="size-4" />
            Download ZIP
          </button>
          <button
            onClick={handlePrint}
            className="h-11 inline-flex items-center gap-2 rounded-2xl border bg-card px-4 text-sm font-bold hover:bg-muted active:scale-95 transition-all min-h-[44px]"
          >
            <Printer className="size-4" />
            Print A4 Sheet
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
        {Array.from({ length: settings.numberOfTables }, (_, i) => i + 1).map((table) => {
          const url = makeTableUrl(table);
          return (
            <div
              id={`table-qr-${table}`}
              key={table}
              className="rounded-3xl border border-border/60 bg-card p-4 sm:p-6 text-center print:shadow-none print:border print:break-inside-avoid space-y-3.5 sm:space-y-4 shadow-sm"
            >
              <p className="text-xl font-bold font-qr-serif text-foreground tracking-tight">
                Scan for order & menu
              </p>

              <div className="inline-flex rounded-2xl bg-white p-3 sm:p-3.5 shadow-sm border border-border/40 max-w-full overflow-hidden">
                <QRCodeSVG
                  value={url}
                  size={170}
                  level="H"
                  includeMargin={false}
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                  className="size-36 sm:size-44 md:size-48"
                />
              </div>

              <div>
                <p className="text-base font-bold font-qr-serif text-foreground">{settings.businessName}</p>
                <p className="text-xs font-semibold text-muted-foreground mt-0.5 font-mono">Table {table}</p>
              </div>

              <div className="pt-2 flex items-center justify-center gap-2 print:hidden">
                <button
                  onClick={() => handleDownloadSingle(table)}
                  className="h-10 inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-muted/40 hover:bg-muted px-3.5 text-xs font-bold text-foreground active:scale-95 transition-all min-h-[40px]"
                >
                  <Download className="size-3.5" />
                  PNG
                </button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-muted/40 hover:bg-muted px-3.5 text-xs font-bold text-foreground active:scale-95 transition-all min-h-[40px]"
                >
                  <ExternalLink className="size-3.5" />
                  Open
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <style jsx global>{`
        @media print {
          @page {
            margin: 10mm;
            size: A4 portrait;
          }
          body {
            background: white !important;
            color: black !important;
          }
          header,
          nav,
          aside,
          button[aria-label="Open navigation menu"],
          .print\\:hidden {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
