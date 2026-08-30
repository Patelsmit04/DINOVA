"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Eye, EyeOff, GripVertical, X, Check, Loader2, Tags } from "lucide-react";

interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isVisible: boolean;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });

      if (!res.ok) throw new Error();
      toast.success("Category added");
      setNewName("");
      fetchCategories();
    } catch {
      toast.error("Failed to add category");
    } finally {
      setAdding(false);
    }
  }

  async function handleUpdate(id: string) {
    if (!editName.trim()) return;
    setSaving(true);

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
      });

      if (!res.ok) throw new Error();
      toast.success("Category updated");
      setEditingId(null);
      fetchCategories();
    } catch {
      toast.error("Failed to update category");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisibility(id: string, currentVisibility: boolean) {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: !currentVisibility }),
      });

      if (!res.ok) throw new Error();
      toast.success(currentVisibility ? "Category hidden" : "Category visible");
      fetchCategories();
    } catch {
      toast.error("Failed to update visibility");
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? Products in this category will also be deleted.`)) return;

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error();
      toast.success("Category deleted");
      fetchCategories();
    } catch {
      toast.error("Failed to delete category");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Categories</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Organize your menu items into structured categories.
          </p>
        </div>
        {categories.length > 0 && (
          <span className="text-xs font-semibold text-muted-foreground bg-muted px-3 py-1 rounded-full border border-border/40 self-start sm:self-auto">
            {categories.length} {categories.length === 1 ? "category" : "categories"}
          </span>
        )}
      </div>

      {/* Add category form */}
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Starters, Main Course)…"
          className="h-11 flex-1 rounded-2xl border border-input bg-card/80 px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/20 shadow-sm"
        />
        <button
          type="submit"
          disabled={adding || !newName.trim()}
          className="inline-flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-purple-600 px-5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none shrink-0"
        >
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          <span>Add</span>
        </button>
      </form>

      {/* Categories list */}
      {categories.length === 0 ? (
        <div className="rounded-3xl border border-border/60 bg-card p-12 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Tags className="size-6" />
          </div>
          <h3 className="mt-4 font-bold text-lg text-foreground">No categories yet</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
            Add your first category above to start organizing your restaurant menu.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-border/60 bg-card overflow-hidden shadow-sm">
          <div className="divide-y divide-border/60">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-3.5 px-5 py-4 group hover:bg-muted/40 transition-colors"
              >
                <GripVertical className="size-4 text-muted-foreground/30 shrink-0 cursor-grab" />

                {editingId === cat.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleUpdate(cat.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 transition-all dark:bg-input/30"
                    />
                    <button
                      onClick={() => handleUpdate(cat.id)}
                      disabled={saving}
                      className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition-colors"
                      title="Save"
                    >
                      {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4 stroke-[2.5]" />}
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="inline-flex size-9 items-center justify-center rounded-xl bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
                      title="Cancel"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className={`flex-1 text-sm font-semibold ${!cat.isVisible ? "text-muted-foreground line-through" : "text-foreground"}`}>
                      {cat.name}
                    </span>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={() => handleToggleVisibility(cat.id, cat.isVisible)}
                        className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all"
                        title={cat.isVisible ? "Hide category" : "Show category"}
                        aria-label={cat.isVisible ? "Hide category" : "Show category"}
                      >
                        {cat.isVisible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                      </button>
                      <button
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditName(cat.name);
                        }}
                        className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all"
                        title="Edit category"
                        aria-label="Edit category"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id, cat.name)}
                        className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95 transition-all"
                        title="Delete category"
                        aria-label="Delete category"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
