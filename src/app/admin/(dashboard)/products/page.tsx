"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Search,
  Package,
  CircleDot,
  Wand2,
} from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { CustomSelect } from "@/components/custom-select";

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  unit: string | null;
  foodType: string;
  isAvailable: boolean;
  isVisible: boolean;
  categoryId: string;
  category: { name: string };
  imageUrl: string | null;
}

const FOOD_TYPES = [
  { value: "VEG", label: "Veg", color: "text-emerald-600 dark:text-emerald-400" },
  { value: "NON_VEG", label: "Non-Veg", color: "text-rose-600 dark:text-rose-400" },
  { value: "VEGAN", label: "Vegan (Plant-Based)", color: "text-green-500 dark:text-green-400" },
  { value: "EGG", label: "Contains Egg", color: "text-amber-500 dark:text-amber-400" },
  { value: "NA", label: "N/A", color: "text-muted-foreground" },
];

const emptyForm = {
  name: "",
  description: "",
  price: "",
  unit: "",
  foodType: "NA",
  categoryId: "",
  isAvailable: true,
  isVisible: true,
  imageUrl: null as string | null,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const [showMagicModal, setShowMagicModal] = useState(false);
  const [magicText, setMagicText] = useState("");
  const [magicFile, setMagicFile] = useState<File | null>(null);
  const [magicLoading, setMagicLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
      ]);
      const [prodData, catData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
      ]);
      setProducts(prodData);
      setCategories(catData);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function openAddForm() {
    setForm({ ...emptyForm, categoryId: categories[0]?.id || "" });
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      unit: product.unit || "",
      foodType: product.foodType,
      categoryId: product.categoryId,
      isAvailable: product.isAvailable,
      isVisible: product.isVisible,
      imageUrl: product.imageUrl,
    });
    setEditingId(product.id);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.price || !form.categoryId) {
      toast.error("Name, price, and category are required");
      return;
    }
    setSaving(true);

    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error();
      toast.success(editingId ? "Product updated" : "Product added");
      closeForm();
      fetchData();
    } catch {
      toast.error("Failed to save product");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(id: string, current: boolean) {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !current }),
      });
      if (!res.ok) throw new Error();
      toast.success(current ? "Marked out of stock" : "Marked available");
      fetchData();
    } catch {
      toast.error("Failed to update");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Product deleted");
      fetchData();
    } catch {
      toast.error("Failed to delete");
    }
  }

  async function handleMagicImport(e: React.FormEvent) {
    e.preventDefault();
    if (!magicText && !magicFile) {
      toast.error("Please provide text or an image");
      return;
    }
    setMagicLoading(true);

    try {
      const formData = new FormData();
      if (magicText) formData.append("text", magicText);
      if (magicFile) formData.append("image", magicFile);

      const res = await fetch("/api/products/magic-import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");

      toast.success(data.message || "Import successful!");
      setShowMagicModal(false);
      setMagicText("");
      setMagicFile(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to import menu");
    } finally {
      setMagicLoading(false);
    }
  }

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      filterCategory === "all" || p.categoryId === filterCategory;
    return matchesSearch && matchesCategory;
  });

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Products</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {products.length} {products.length === 1 ? "product" : "products"} in your menu
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <button
            onClick={() => setShowMagicModal(true)}
            className="inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-xl border border-border/80 bg-card hover:bg-muted/80 px-3.5 sm:px-5 text-xs sm:text-sm font-semibold text-foreground shadow-xs transition-all"
          >
            <Wand2 className="size-3.5 sm:size-4 text-primary" />
            <span>AI Menu Import</span>
          </button>
          <button
            onClick={openAddForm}
            disabled={categories.length === 0}
            className="inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-xl bg-primary hover:bg-primary/90 px-3.5 sm:px-5 text-xs sm:text-sm font-semibold text-primary-foreground shadow-xs transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            <Plus className="size-3.5 sm:size-4" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="rounded-3xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning font-semibold">
          You need to create at least one category before adding products.
        </div>
      )}

      {/* Filters */}
      {products.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products by name or category…"
              className="h-11 w-full rounded-2xl border border-input bg-card/80 pl-11 pr-4 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20 shadow-sm"
            />
          </div>
          <CustomSelect
            value={filterCategory}
            onChange={(value) => setFilterCategory(value)}
            options={[
              { value: "all", label: "All categories" },
              ...categories.map(cat => ({ value: cat.id, label: cat.name }))
            ]}
          />
        </div>
      )}

      {/* Magic Import Modal */}
      {showMagicModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl border border-border/60 bg-card shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
                <Wand2 className="size-5 text-primary" />
                AI Magic Import
              </h2>
              <button
                onClick={() => {
                  setShowMagicModal(false);
                  setMagicText("");
                  setMagicFile(null);
                }}
                className="rounded-full p-2 hover:bg-muted text-muted-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>
            
            <p className="text-sm text-muted-foreground leading-relaxed">
              Upload a picture of your menu or paste raw text. AI will parse items, descriptions, prices, and categories automatically.
            </p>

            <form onSubmit={handleMagicImport} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Menu Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setMagicFile(e.target.files?.[0] || null)}
                  className="w-full text-sm file:mr-4 file:rounded-2xl file:border-0 file:bg-primary/10 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-primary hover:file:bg-primary/20 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2 my-2 text-xs text-muted-foreground font-semibold uppercase tracking-widest">
                <div className="h-px bg-border flex-1"></div>
                OR
                <div className="h-px bg-border flex-1"></div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Raw Menu Text (Optional)</label>
                <textarea
                  value={magicText}
                  onChange={(e) => setMagicText(e.target.value)}
                  placeholder="Paste menu text here..."
                  className="h-32 w-full rounded-2xl border border-input bg-background/50 p-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 transition-all resize-none dark:bg-input/20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setShowMagicModal(false)}
                  disabled={magicLoading}
                  className="h-10 rounded-xl px-5 text-sm font-semibold border bg-background hover:bg-muted transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={magicLoading || (!magicText && !magicFile)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-500/25 transition-all disabled:opacity-50"
                >
                  {magicLoading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Analyzing Menu…</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="size-4" />
                      <span>Import Now</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-border/60 bg-card shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">
                {editingId ? "Edit Product" : "Add Product"}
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
                  Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Paneer Tikka"
                  required
                  className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Short appetizing description…"
                  rows={2}
                  className="w-full rounded-2xl border border-input bg-background/50 p-3.5 text-sm outline-none resize-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Price (₹) <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="0.00"
                    required
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Portion / Unit
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="e.g. 250 gm, 500 ml"
                    className="h-11 w-full rounded-2xl border border-input bg-background/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20"
                  />
                </div>
              </div>

              {/* Portion Quick Selector (Grams / Milliliters / Standard) */}
              <div className="space-y-2.5 rounded-2xl border border-border/60 bg-muted/30 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <span>Portion Quick Select</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Click to apply to Unit</span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 w-full sm:w-auto">
                      Dishes (gm):
                    </span>
                    {["100 gm", "200 gm", "250 gm", "350 gm", "500 gm", "1 kg"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setForm({ ...form, unit: preset })}
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all ${
                          form.unit === preset
                            ? "bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm"
                            : "bg-card border-border/60 hover:bg-muted text-foreground"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 w-full sm:w-auto">
                      Liquids (ml):
                    </span>
                    {["180 ml", "250 ml", "330 ml", "500 ml", "750 ml", "1 L"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setForm({ ...form, unit: preset })}
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all ${
                          form.unit === preset
                            ? "bg-sky-500/20 border-sky-500 text-sky-700 dark:text-sky-300 shadow-sm"
                            : "bg-card border-border/60 hover:bg-muted text-foreground"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400 w-full sm:w-auto">
                      Standard:
                    </span>
                    {["per plate", "1 pcs", "half plate", "full plate"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setForm({ ...form, unit: preset })}
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all ${
                          form.unit === preset
                            ? "bg-purple-500/20 border-purple-500 text-purple-700 dark:text-purple-300 shadow-sm"
                            : "bg-card border-border/60 hover:bg-muted text-foreground"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Category <span className="text-destructive">*</span>
                  </label>
                  <CustomSelect
                    value={form.categoryId}
                    onChange={(value) => setForm({ ...form, categoryId: value })}
                    options={[
                      { value: "", label: "Select…" },
                      ...categories.map(cat => ({ value: cat.id, label: cat.name }))
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Food type</label>
                  <CustomSelect
                    value={form.foodType}
                    onChange={(value) => setForm({ ...form, foodType: value })}
                    options={FOOD_TYPES}
                  />
                </div>
              </div>

              <ImageUpload
                label="Product Image"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
              />

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) =>
                      setForm({ ...form, isAvailable: e.target.checked })
                    }
                    className="size-4 rounded accent-primary"
                  />
                  Available
                </label>
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isVisible}
                    onChange={(e) =>
                      setForm({ ...form, isVisible: e.target.checked })
                    }
                    className="size-4 rounded accent-primary"
                  />
                  Visible on menu
                </label>
              </div>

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
                  className="h-11 flex-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold shadow-xs transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin mx-auto" />
                  ) : editingId ? (
                    "Update Product"
                  ) : (
                    "Add Product"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products List */}
      {filteredProducts.length === 0 && !loading ? (
        <div className="rounded-3xl border border-border/60 bg-card p-12 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Package className="size-6" />
          </div>
          <h3 className="mt-4 font-bold text-lg text-foreground">
            {products.length === 0
              ? "No products yet"
              : "No products match your search"}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
            {products.length === 0
              ? "Add your first product to start building your menu."
              : "Try adjusting your search query or category filter."}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm">
          {/* Table header */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_120px_140px_120px] gap-4 px-6 py-3 border-b border-border/60 bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            <span>Product</span>
            <span>Price</span>
            <span>Category</span>
            <span className="text-right">Actions</span>
          </div>

          <div className="divide-y divide-border/60">
            {filteredProducts.map((product) => {
              const ft = FOOD_TYPES.find((f) => f.value === product.foodType);
              return (
                <div
                  key={product.id}
                  className="flex flex-col sm:grid sm:grid-cols-[1fr_120px_140px_120px] gap-2 sm:gap-4 px-3.5 sm:px-6 py-3 sm:py-4 group hover:bg-muted/30 transition-colors"
                >
                  {/* Product info */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    {product.imageUrl ? (
                      <div className="relative shrink-0">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="size-11 rounded-xl object-cover bg-muted border border-border/40"
                        />
                        {product.foodType !== "NA" && (
                          <CircleDot className={`size-4 absolute -top-1.5 -left-1.5 rounded-full bg-background p-0.5 ${ft?.color}`} />
                        )}
                      </div>
                    ) : (
                      product.foodType !== "NA" && (
                        <CircleDot className={`size-4 mt-1 shrink-0 ${ft?.color}`} />
                      )
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-semibold truncate ${
                            !product.isAvailable
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }`}
                        >
                          {product.name}
                        </span>
                        {!product.isAvailable && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                            Out of stock
                          </span>
                        )}
                      </div>
                      {product.description && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  <div className="text-sm font-bold font-mono text-foreground sm:py-1">
                    ₹{product.price.toFixed(2)}
                    {product.unit && (
                      <span className="font-normal text-muted-foreground text-xs font-sans">
                        {" "}
                        / {product.unit}
                      </span>
                    )}
                  </div>

                  {/* Category */}
                  <div className="text-xs text-muted-foreground sm:py-1">
                    <span className="inline-flex items-center rounded-full bg-muted border border-border/40 px-2.5 py-1 text-xs font-semibold text-foreground">
                      {product.category.name}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 sm:justify-end opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() =>
                        handleToggleAvailability(
                          product.id,
                          product.isAvailable
                        )
                      }
                      className={`inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold transition-all active:scale-95 min-h-[36px] ${
                        product.isAvailable
                          ? "text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20"
                          : "text-rose-600 bg-rose-500/10 hover:bg-rose-500/20"
                      }`}
                    >
                      {product.isAvailable ? "In stock" : "Restock"}
                    </button>
                    <button
                      onClick={() => openEditForm(product)}
                      className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all"
                      title="Edit product"
                      aria-label="Edit product"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id, product.name)}
                      className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95 transition-all"
                      title="Delete product"
                      aria-label="Delete product"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
