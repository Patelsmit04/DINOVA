"use client";

import { useState, useRef } from "react";
import { Download, Upload, ShieldCheck, Loader2, Check, RefreshCw, AlertCircle, FileText } from "lucide-react";
import { toast } from "sonner";

export function DataBackupSection() {
  const [downloading, setDownloading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<any>(null);

  const [options, setOptions] = useState({
    restoreMenu: true,
    restoreTaxes: true,
    restoreSettings: true,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleDownloadBackup() {
    setDownloading(true);
    try {
      const res = await fetch("/api/admin/backup");
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to export backup");
      }
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dinova-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast.success("Full restaurant backup downloaded successfully!");
    } catch (err: any) {
      toast.error(err?.message || "Could not download backup. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".json")) {
      toast.error("Please select a valid DINOVA JSON backup file.");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json || !json.data) {
          toast.error("Invalid backup file format.");
          setSelectedFile(null);
          setFileContent(null);
          return;
        }
        setFileContent(json);
      } catch {
        toast.error("Could not read backup file.");
        setSelectedFile(null);
        setFileContent(null);
      }
    };
    reader.readAsText(file);
  }

  async function handleRestore() {
    if (!fileContent) {
      toast.error("Please select a valid backup file first.");
      return;
    }

    if (!options.restoreMenu && !options.restoreTaxes && !options.restoreSettings) {
      toast.error("Please select at least one option to restore.");
      return;
    }

    setRestoring(true);
    try {
      const res = await fetch("/api/admin/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backupData: fileContent,
          options,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Restore failed");

      toast.success("Data restored successfully! Refreshing view...");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      toast.error(err.message || "Failed to restore backup");
    } finally {
      setRestoring(false);
    }
  }

  return (
    <section className="rounded-3xl border border-border/60 bg-card p-6 space-y-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h2 className="font-bold text-base text-foreground">Data Backup & Disaster Recovery</h2>
            <p className="text-xs text-muted-foreground">Download full backup or selectively restore menu, taxes, and settings.</p>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={handleDownloadBackup}
          disabled={downloading}
          className="h-12 rounded-2xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-semibold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          <span>Download Full Backup (JSON)</span>
        </button>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-12 rounded-2xl bg-card hover:bg-muted text-foreground border border-border/60 font-semibold text-xs transition-all flex items-center justify-center gap-2"
        >
          <Upload className="size-4 text-emerald-600" />
          <span>Restore Backup (Advanced)</span>
        </button>
      </div>

      {/* Restore Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <RefreshCw className="size-5 text-primary" />
                <h3 className="font-bold text-base">Advanced Data Restore</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setSelectedFile(null);
                  setFileContent(null);
                }}
                className="text-muted-foreground hover:text-foreground text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {/* Select file */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                1. Select Backup JSON File
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-4 flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
              >
                <FileText className="size-4 text-primary" />
                <span>{selectedFile ? selectedFile.name : "Click to select .json backup file"}</span>
              </button>
            </div>

            {/* Selective options */}
            <div className="space-y-2.5 pt-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                2. Select What To Restore
              </label>
              <div className="space-y-2 rounded-2xl border bg-muted/30 p-3">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.restoreMenu}
                    onChange={(e) => setOptions({ ...options, restoreMenu: e.target.checked })}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span>Full Menu Categories & Products (Prices, Stock)</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.restoreTaxes}
                    onChange={(e) => setOptions({ ...options, restoreTaxes: e.target.checked })}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span>Tax Rules & Configurations</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.restoreSettings}
                    onChange={(e) => setOptions({ ...options, restoreSettings: e.target.checked })}
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span>Shop Details & Business Settings</span>
                </label>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setSelectedFile(null);
                  setFileContent(null);
                }}
                className="flex-1 h-11 rounded-xl border border-border text-xs font-semibold hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRestore}
                disabled={restoring || !fileContent}
                className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {restoring ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                <span>Restore Selected</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
