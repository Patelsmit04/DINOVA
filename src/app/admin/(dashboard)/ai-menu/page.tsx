"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Utensils,
  Coffee,
  Flame,
  Wine,
  Pizza,
  Wand2,
  FileText,
  Upload,
  Check,
  Plus,
  Trash2,
  ArrowRight,
  RefreshCw,
  Tag,
  DollarSign,
  Info,
} from "lucide-react";
import { toast } from "sonner";

interface ProductItem {
  name: string;
  description: string;
  price: number;
  foodType: "VEG" | "NON_VEG" | "NA";
  imageUrl: string;
}

interface CategoryItem {
  name: string;
  products: ProductItem[];
}

const PRESET_CUISINES = [
  {
    id: "italian",
    name: "Italian Trattoria",
    icon: Pizza,
    badge: "Popular",
    desc: "Antipasti, Handcrafted Pasta, Wood-Fired Pizza & Tiramisu",
    color: "from-amber-500/20 to-red-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  {
    id: "indian",
    name: "Royal Indian Gourmet",
    icon: Flame,
    badge: "Rich Spice",
    desc: "Charcoal Kebabs, Velvety Butter Chicken, Dum Biryani & Naan",
    color: "from-orange-500/20 to-amber-500/20 text-orange-600 dark:text-orange-400 border-orange-500/30",
  },
  {
    id: "cafe",
    name: "Artisanal Coffee & Brunch",
    icon: Coffee,
    badge: "Trending",
    desc: "Cold Brews, Smashed Avocado Toast, Croissants & Tarts",
    color: "from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  {
    id: "burgers",
    name: "Smash Burgers & Shakes",
    icon: Utensils,
    badge: "Fast Casual",
    desc: "Angus Beef Smash, Truffle Fries & Pretzel Monster Shakes",
    color: "from-purple-500/20 to-indigo-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30",
  },
];

export default function AIMenuPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"presets" | "prompt" | "scan">("presets");
  const [selectedPreset, setSelectedPreset] = useState("italian");
  const [customPrompt, setCustomPrompt] = useState("");
  const [rawText, setRawText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Generated Menu Data State
  const [categories, setCategories] = useState<CategoryItem[]>([
    {
      name: "Antipasti & Starters",
      products: [
        {
          name: "Truffle & Wild Mushroom Arancini",
          description: "Golden crispy risotto spheres filled with forest mushrooms, melted fontina cheese & black truffle aioli.",
          price: 490,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=600&q=80",
        },
        {
          name: "Heritage Tomato & Burrata Caprese",
          description: "Creamy Artisanal Burrata, heirloom tomatoes, fresh basil pesto & 12-year aged balsamic drizzle.",
          price: 580,
          foodType: "VEG",
          imageUrl: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
    {
      name: "Handcrafted Pasta & Risotto",
      products: [
        {
          name: "Slow-Cooked Tuscan Ragù Pappardelle",
          description: "Wide ribbon pasta tossed in 8-hour braised tender lamb ragù with rosemary & aged Parmigiano Reggiano.",
          price: 720,
          foodType: "NON_VEG",
          imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        },
      ],
    },
  ]);

  // Handle Menu Generation
  const handleGenerate = async (presetId?: string) => {
    setIsGenerating(true);
    try {
      const p = presetId || selectedPreset;
      const res = await fetch("/api/ai/generate-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab === "presets" ? "preset" : activeTab === "prompt" ? "prompt" : "scan",
          preset: p,
          prompt: customPrompt,
          rawText: rawText,
        }),
      });

      if (!res.ok) throw new Error("Failed to generate menu");
      const data = await res.json();
      if (data.categories && data.categories.length > 0) {
        setCategories(data.categories);
        toast.success("AI Menu generated successfully!");
      }
    } catch {
      toast.error("Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle Importing to Database
  const handleImport = async () => {
    if (categories.length === 0) {
      toast.error("No categories to import!");
      return;
    }

    setIsImporting(true);
    try {
      const res = await fetch("/api/ai/import-menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories }),
      });

      if (!res.ok) throw new Error("Import failed");
      const data = await res.json();
      
      toast.success(
        `Imported ${data.categoriesCreated || 0} categories & ${data.productsCreated || 0} products into your menu!`
      );
      router.push("/admin/products");
      router.refresh();
    } catch {
      toast.error("Failed to import menu into database");
    } finally {
      setIsImporting(false);
    }
  };

  // Inline editing helper
  const updateProduct = (cIdx: number, pIdx: number, field: keyof ProductItem, value: any) => {
    const next = [...categories];
    next[cIdx].products[pIdx] = { ...next[cIdx].products[pIdx], [field]: value };
    setCategories(next);
  };

  const removeProduct = (cIdx: number, pIdx: number) => {
    const next = [...categories];
    next[cIdx].products.splice(pIdx, 1);
    if (next[cIdx].products.length === 0) {
      next.splice(cIdx, 1);
    }
    setCategories(next);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-in fade-in duration-300">
      {/* Top Banner Header */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-r from-primary/10 via-purple-500/10 to-indigo-500/10 p-4 sm:p-6 md:p-8 backdrop-blur-xl shadow-lg">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-bold border border-primary/20 shadow-xs">
              <Sparkles className="size-3.5 animate-pulse" />
              <span>AI Magic Generator</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-foreground">
              AI Menu Importer & Creator
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base max-w-xl">
              Instantly craft complete, mouth-watering digital menus with AI. Choose from curated cuisine templates, describe your restaurant concept, or scan existing menus.
            </p>
          </div>

          <button
            onClick={handleImport}
            disabled={isImporting || categories.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-primary via-primary/95 to-purple-600 text-primary-foreground font-bold text-sm shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 shrink-0"
          >
            {isImporting ? (
              <>
                <RefreshCw className="size-4 animate-spin" />
                <span>Importing to Menu...</span>
              </>
            ) : (
              <>
                <Check className="size-4" />
                <span>Import {categories.reduce((acc, c) => acc + c.products.length, 0)} Items to Store</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Input Mode Selector Tabs */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-muted/50 border border-border/60 max-w-2xl overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab("presets")}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap ${
            activeTab === "presets"
              ? "bg-background text-foreground shadow-sm border border-border/80"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="size-4 text-primary shrink-0" />
          <span className="whitespace-nowrap">Cuisine Presets</span>
        </button>

        <button
          onClick={() => setActiveTab("prompt")}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap ${
            activeTab === "prompt"
              ? "bg-background text-foreground shadow-sm border border-border/80"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Wand2 className="size-4 text-purple-500 shrink-0" />
          <span className="whitespace-nowrap">Custom Prompt</span>
        </button>

        <button
          onClick={() => setActiveTab("scan")}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap ${
            activeTab === "scan"
              ? "bg-background text-foreground shadow-sm border border-border/80"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="size-4 text-emerald-500 shrink-0" />
          <span className="whitespace-nowrap">Menu Scanner / Text</span>
        </button>
      </div>

      {/* Tab 1: Cuisine Presets */}
      {activeTab === "presets" && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PRESET_CUISINES.map((preset) => {
              const Icon = preset.icon;
              const isSelected = selectedPreset === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => {
                    setSelectedPreset(preset.id);
                    handleGenerate(preset.id);
                  }}
                  className={`group cursor-pointer relative p-5 rounded-2xl border transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between ${
                    isSelected
                      ? `bg-gradient-to-br ${preset.color} shadow-lg ring-2 ring-primary/40`
                      : "bg-card border-border/60 hover:border-primary/40 hover:bg-muted/30"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="size-10 rounded-xl bg-background/80 backdrop-blur-md flex items-center justify-center shadow-xs">
                        <Icon className="size-5 text-primary" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {preset.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-foreground">{preset.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {preset.desc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center justify-between text-xs font-bold text-primary">
                    <span>Generate Menu</span>
                    <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Custom Prompt */}
      {activeTab === "prompt" && (
        <div className="bg-card border border-border/80 rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <Wand2 className="size-5 text-purple-500" />
              Describe Your Restaurant Concept
            </h3>
            <p className="text-xs text-muted-foreground">
              Enter any prompt (e.g. "A cozy Japanese Ramen & Boba Tea shop with vegan options and matcha desserts").
            </p>
          </div>

          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="e.g. Authentic Mexican Taqueria serving birria tacos, loaded nachos, churros, and horchata..."
            className="w-full h-28 p-4 rounded-2xl border border-border bg-muted/20 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
          />

          <button
            onClick={() => handleGenerate()}
            disabled={isGenerating || !customPrompt.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-md hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            {isGenerating ? <RefreshCw className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            <span>Generate with AI</span>
          </button>
        </div>
      )}

      {/* Tab 3: Menu Text/Scanner */}
      {activeTab === "scan" && (
        <div className="bg-card border border-border/80 rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <FileText className="size-5 text-emerald-500" />
              Paste Menu Text or Raw Items
            </h3>
            <p className="text-xs text-muted-foreground">
              Paste dish names, prices, or messy menu text. AI will parse & structure them automatically into categories.
            </p>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Starters: Caesar Salad $12, Garlic Bread $8&#10;Mains: Grilled Salmon $24, Ribeye Steak $32..."
            className="w-full h-32 p-4 rounded-2xl border border-border bg-muted/20 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
          />

          <button
            onClick={() => handleGenerate()}
            disabled={isGenerating || !rawText.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-md hover:bg-emerald-700 transition-all disabled:opacity-50"
          >
            {isGenerating ? <RefreshCw className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
            <span>Parse & Build Menu</span>
          </button>
        </div>
      )}

      {/* Live AI Generated Preview Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Tag className="size-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-foreground">AI Menu Preview & Editor</h2>
              <p className="text-xs text-muted-foreground">
                Review, edit dish details, or add new items before importing to your live digital menu.
              </p>
            </div>
          </div>

          <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {categories.reduce((acc, c) => acc + c.products.length, 0)} Dishes Ready
          </span>
        </div>

        {isGenerating ? (
          <div className="p-16 rounded-3xl border border-dashed text-center space-y-4 bg-muted/20 animate-pulse">
            <Sparkles className="size-10 text-primary mx-auto animate-spin" />
            <h3 className="font-bold text-lg">Designing your digital menu with AI...</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Crafting appetizers, main courses, desserts, pricing, and high-res food images.
            </p>
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 rounded-3xl border border-dashed text-center space-y-3 bg-muted/20">
            <Info className="size-8 text-muted-foreground mx-auto" />
            <h3 className="font-bold text-base">No items generated yet</h3>
            <p className="text-xs text-muted-foreground">
              Select a cuisine preset above or type a custom prompt to build your menu.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {categories.map((cat, cIdx) => (
              <div
                key={cIdx}
                className="bg-card border border-border/80 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between border-b pb-3">
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => {
                      const next = [...categories];
                      next[cIdx].name = e.target.value;
                      setCategories(next);
                    }}
                    className="font-black text-lg text-foreground bg-transparent focus:outline-none focus:border-b focus:border-primary px-1"
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    {cat.products.length} product{cat.products.length !== 1 ? "s" : ""}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {cat.products.map((prod, pIdx) => (
                    <div
                      key={pIdx}
                      className="group relative p-4 rounded-2xl border border-border/60 bg-muted/20 hover:border-primary/40 transition-all space-y-3"
                    >
                      <button
                        onClick={() => removeProduct(cIdx, pIdx)}
                        className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                        title="Remove product"
                      >
                        <Trash2 className="size-4" />
                      </button>

                      <div className="flex gap-3">
                        <img
                          src={prod.imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80"}
                          alt={prod.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80";
                          }}
                          className="size-16 rounded-xl object-cover bg-muted border border-border/60 shrink-0"
                        />
                        <div className="flex-1 space-y-1 pr-6">
                          <input
                            type="text"
                            value={prod.name}
                            onChange={(e) => updateProduct(cIdx, pIdx, "name", e.target.value)}
                            className="font-bold text-sm text-foreground bg-transparent w-full focus:outline-none focus:ring-1 focus:ring-primary/40 rounded px-1"
                          />
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-primary">₹</span>
                            <input
                              type="number"
                              value={prod.price}
                              onChange={(e) => updateProduct(cIdx, pIdx, "price", parseFloat(e.target.value) || 0)}
                              className="w-20 text-xs font-bold text-foreground bg-transparent focus:outline-none focus:ring-1 focus:ring-primary/40 rounded px-1"
                            />
                            <button
                              onClick={() =>
                                updateProduct(
                                  cIdx,
                                  pIdx,
                                  "foodType",
                                  prod.foodType === "VEG" ? "NON_VEG" : "VEG"
                                )
                              }
                              className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase border transition-colors ${
                                prod.foodType === "VEG"
                                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                  : "bg-red-500/10 text-red-600 border-red-500/30"
                              }`}
                            >
                              {prod.foodType}
                            </button>
                          </div>
                        </div>
                      </div>

                      <textarea
                        value={prod.description || ""}
                        onChange={(e) => updateProduct(cIdx, pIdx, "description", e.target.value)}
                        placeholder="Description..."
                        className="w-full text-xs text-muted-foreground bg-transparent border-t border-border/40 pt-2 focus:outline-none focus:ring-1 focus:ring-primary/40 rounded resize-none h-12"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
