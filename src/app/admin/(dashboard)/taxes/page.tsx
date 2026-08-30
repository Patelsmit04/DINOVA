"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, Loader2, Percent, ToggleLeft, ToggleRight } from "lucide-react";
import { CustomSelect } from "@/components/custom-select";
import { FeatureLockCard } from "@/components/admin/feature-lock-card";
import { SubscriptionStatusInfo } from "@/lib/subscription";

interface Tax {
  id: string;
  name: string;
  type: string;
  value: number;
  appliesTo: string;
  categoryId: string | null;
  isEnabled: boolean;
  sortOrder: number;
}

interface Category {
  id: string;
  name: string;
}

const emptyForm = {
  name: "",
  type: "PERCENTAGE",
  value: "",
  appliesTo: "ENTIRE_BILL",
  categoryId: "",
  isEnabled: true,
};

export default function TaxesPage() {
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subInfo, setSubInfo] = useState<SubscriptionStatusInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [taxRes, catRes, subRes] = await Promise.all([
        fetch("/api/taxes"),
        fetch("/api/categories"),
        fetch("/api/subscription"),
      ]);

      if (taxRes.ok) setTaxes(await taxRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (subRes.ok) {
        const subData = await subRes.json();
        setSubInfo(subData.info);
      }
    } catch {
      toast.error("Failed to load taxes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(tax: Tax) {
    setForm({
      name: tax.name,
      type: tax.type,
      value: String(tax.value),
      appliesTo: tax.appliesTo,
      categoryId: tax.categoryId || "",
      isEnabled: tax.isEnabled,
    });
    setEditingId(tax.id);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.value) {
      toast.error("Name and value are required");
      return;
    }
    setSaving(true);

    try {
      const url = editingId ? `/api/taxes/${editingId}` : "/api/taxes";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          value: parseFloat(form.value),
          categoryId: form.appliesTo === "CATEGORY" ? form.categoryId : null,
        }),
      });

      if (!res.ok) throw new Error();
      toast.success(editingId ? "Tax updated" : "Tax added");
      closeForm();
      fetchData();
    } catch {
      toast.error("Failed to save tax");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: string, current: boolean) {
    try {
      const res = await fetch(`/api/taxes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: !current }),
      });
      if (!res.ok) throw new Error();
      toast.success(current ? "Tax disabled" : "Tax enabled");
      fetchData();
    } catch {
      toast.error("Failed to update");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete tax "${name}"?`)) return;
    try {
      const res = await fetch(`/api/taxes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Tax deleted");
      fetchData();
    } catch {
      toast.error("Failed to delete");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isUnlocked = subInfo?.plan === "Pro" || subInfo?.plan === "Enterprise";

  if (!isUnlocked) {
    return (
      <div className="w-full py-6">
        <FeatureLockCard
          title="Tax Configurations & Charges"
          description="Custom tax rules, GST breakdown, and category-level tax assignments are reserved for Pro and Enterprise plans."
          requiredPlan="Pro or Enterprise"
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Taxes</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure taxes and charges applied to customer orders.
          </p>
        </div>
        <button
          onClick={openAddForm}
          className="inline-flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-purple-600 px-5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:scale-[1.01] active:scale-[0.99] transition-all"
        >
          <Plus className="size-4" />
          <span>Add tax</span>
        </button>
      </div>

      {/* Tax Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl border border-border/60 bg-card shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">
                {editingId ? "Edit Tax Rule" : "Add Tax Rule"}
              </h2>
              <button
                onClick={closeForm}
                className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tax name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. GST, Service Tax"
                  required
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Type</label>
                  <CustomSelect
                    value={form.type}
                    onChange={(value) => setForm({ ...form, type: value })}
                    options={[
                      { value: "PERCENTAGE", label: "Percentage (%)" },
                      { value: "FLAT", label: "Flat (₹)" }
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Value <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    placeholder={form.type === "PERCENTAGE" ? "e.g. 5" : "e.g. 20"}
                    required
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Applies to</label>
                <CustomSelect
                  value={form.appliesTo}
                  onChange={(value) => setForm({ ...form, appliesTo: value })}
                  options={[
                    { value: "ENTIRE_BILL", label: "Entire bill" },
                    { value: "CATEGORY", label: "Specific category" }
                  ]}
                />
              </div>

              {form.appliesTo === "CATEGORY" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category</label>
                  <CustomSelect
                    value={form.categoryId}
                    onChange={(value) => setForm({ ...form, categoryId: value })}
                    options={[
                      { value: "", label: "Select category…" },
                      ...categories.map(cat => ({ value: cat.id, label: cat.name }))
                    ]}
                  />
                </div>
              )}

              <div className="flex gap-3 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={closeForm}
                  className="h-11 flex-1 rounded-2xl border border-input text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 flex-1 rounded-2xl bg-gradient-to-r from-primary to-purple-600 text-primary-foreground text-sm font-bold shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin mx-auto" />
                  ) : editingId ? (
                    "Update"
                  ) : (
                    "Add tax"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Taxes List */}
      {taxes.length === 0 ? (
        <div className="rounded-3xl border border-border/60 bg-card p-12 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Percent className="size-6" />
          </div>
          <h3 className="mt-4 font-bold text-lg text-foreground">No taxes configured</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
            Add taxes like GST or service charges that apply to customer orders.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm divide-y divide-border/60">
          {taxes.map((tax) => (
            <div
              key={tax.id}
              className="flex items-center gap-4 px-6 py-4 group hover:bg-muted/30 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className={`text-sm font-semibold ${!tax.isEnabled ? "text-muted-foreground line-through" : "text-foreground"}`}>
                    {tax.name}
                  </span>
                  <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full font-mono">
                    {tax.type === "PERCENTAGE" ? `${tax.value}%` : `₹${tax.value}`}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {tax.appliesTo === "ENTIRE_BILL" ? "Applies to entire bill" : "Applies to specific category"}
                </p>
              </div>

              <div className="flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleToggle(tax.id, tax.isEnabled)}
                  className={`inline-flex size-9 items-center justify-center rounded-xl transition-colors ${
                    tax.isEnabled
                      ? "text-emerald-600 hover:bg-emerald-500/10"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                  title={tax.isEnabled ? "Disable tax" : "Enable tax"}
                >
                  {tax.isEnabled ? <ToggleRight className="size-6 text-emerald-600" /> : <ToggleLeft className="size-6" />}
                </button>
                <button
                  onClick={() => openEditForm(tax)}
                  className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all"
                  title="Edit tax"
                  aria-label="Edit tax"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  onClick={() => handleDelete(tax.id, tax.name)}
                  className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95 transition-all"
                  title="Delete tax"
                  aria-label="Delete tax"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
