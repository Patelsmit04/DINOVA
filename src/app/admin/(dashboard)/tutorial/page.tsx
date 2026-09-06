import {
  BookOpen,
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  LayoutGrid,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Settings,
  QrCode,
  Wand2,
  Bell,
  Sidebar,
  Brain,
  Sparkles,
  MessageSquare,
  Target,
} from "lucide-react";
import { TutorialImage } from "@/components/admin/tutorial-image";

export default function TutorialPage() {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-16 pb-24 animate-in fade-in duration-500">
      {/* Header */}
      <div className="text-center space-y-4 pt-10">
        <div className="mx-auto size-20 rounded-3xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
          <BookOpen className="size-10" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">Dinova Operating Manual</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          The complete guide to operating your restaurant efficiently. Learn how to use the modern collapsible navigation, build menus with AI, manage KDS tickets, track live tables, and analyze sales.
        </p>
      </div>

      <hr className="border-border" />

      {/* 1. Glass Navigation Sidebar & Header */}
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <Sidebar className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">1. Floating Glass Navigation & Layout</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Collapsible sidebar and top bar designed for maximum workspace.
            </p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            Dinova features a sleek floating glass sidebar designed to maximize your screen space while giving instant access to all core operating modules:
          </p>
          <ul className="space-y-3 mt-4 list-none pl-0">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Collapsible Sidebar:</strong> Toggle between expanded and compact icon-only modes using the toggle button next to your store logo. Your preference is remembered automatically.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Real-Time Notifications Bell:</strong> The top bar features an active notification bell with audio double-chimes when customers request staff attention or request their bill.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Theme Switcher & Trial Status:</strong> Easily switch between Dark Mode and Light Mode, and keep track of your subscription plan.
              </span>
            </li>
          </ul>
        </div>
        <TutorialImage filename="dashboard.png" alt="Admin Dashboard & Modern Sidebar Navigation" />
      </section>

      {/* 2. AI Menu Generator */}
      <section className="space-y-6 bg-card p-4 sm:p-8 rounded-3xl border border-border/80 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Wand2 className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">2. AI Menu Generator & Importer</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Create complete, professional digital menus in seconds using AI.
            </p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            Setting up a menu from scratch used to take hours. With Dinova's <strong>AI Menu Generator</strong>, you can create a complete digital menu in seconds:
          </p>
          <div className="grid sm:grid-cols-3 gap-6 mt-6">
            <div className="space-y-2 bg-background/60 p-4 rounded-2xl border">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">1</span>
                Cuisine Presets
              </h4>
              <p className="text-xs">Select from Italian Trattoria, Royal Indian Gourmet, Artisanal Cafe, or Smash Burgers to instantly generate authentic dishes & images.</p>
            </div>
            <div className="space-y-2 bg-background/60 p-4 rounded-2xl border">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">2</span>
                Custom Concept Prompt
              </h4>
              <p className="text-xs">Describe your unique concept (e.g., "Mexican Street Tacos & Churros") and let AI write dish names, descriptions, prices, and dietary tags.</p>
            </div>
            <div className="space-y-2 bg-background/60 p-4 rounded-2xl border">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">3</span>
                1-Click Import
              </h4>
              <p className="text-xs">Review generated dishes in the live editor, tweak pricing or items, and click "Import to Store" to publish instantly!</p>
            </div>
          </div>
        </div>
        <TutorialImage filename="ai-menu.png" alt="AI Menu Generator & Live Editor" />
      </section>

      {/* 3. Menu Engineering */}
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <UtensilsCrossed className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">3. Menu Engineering (Categories & Products)</h2>
            <p className="text-sm text-muted-foreground mt-1">Organize and update your digital offerings in real-time.</p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            Dinova allows you to update your digital menu on the fly without reprinting paper menus. Any changes are instantly reflected on customer phones upon scanning.
          </p>
          <div className="grid sm:grid-cols-2 gap-6 mt-6">
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 text-xs">1</span>
                Categories
              </h4>
              <p className="text-sm">Group products logically. Toggle category visibility to hide seasonal menus (e.g. Breakfast items after 11 AM).</p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 text-xs">2</span>
                Products & Availability
              </h4>
              <p className="text-sm">Add rich dish descriptions, photos, and prices. Toggle "Available" status off when an ingredient runs out to prevent stock issues.</p>
            </div>
          </div>
        </div>
        <TutorialImage filename="menu-management.png" alt="Menu Management Interface" />
      </section>

      {/* 4. Orders & KDS */}
      <section className="space-y-6 bg-muted/30 p-4 sm:p-8 rounded-3xl border">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <ClipboardList className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">4. Order Processing & Kitchen Display System (KDS)</h2>
            <p className="text-sm text-muted-foreground mt-1">Manage ticket flows and kitchen status in real-time.</p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            When customers place orders, tickets arrive instantly without requiring page refreshes.
          </p>
          <ul className="space-y-3 mt-4 list-none pl-0">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span><strong>Status Pipeline:</strong> Transition orders cleanly through <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">PENDING &rarr; ACCEPTED &rarr; PREPARING &rarr; READY &rarr; SERVED</span>.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span><strong>KDS Tablet Mode:</strong> Click "KDS Mode" at top right to full-screen kitchen tickets on cooking station tablets.</span>
            </li>
          </ul>
        </div>
        <TutorialImage filename="orders-kds.png" alt="Orders Processing & KDS Grid" />
      </section>

      {/* 5. Live Tables & QR Codes */}
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <LayoutGrid className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">5. Live Tables & QR Code Generator</h2>
            <p className="text-sm text-muted-foreground mt-1">Track floor occupancy and print table QR codes.</p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <div className="grid sm:grid-cols-2 gap-8">
            <div>
              <h4 className="font-bold flex items-center gap-2 text-foreground"><LayoutGrid className="size-4 text-purple-500" /> Live Floor Plan</h4>
              <p className="text-sm mt-2">
                Monitor occupancy, table bills, and unpaid orders live in an interactive visual floor grid.
              </p>
            </div>
            <div>
              <h4 className="font-bold flex items-center gap-2 text-foreground"><QrCode className="size-4 text-purple-500" /> Table QR Codes</h4>
              <p className="text-sm mt-2">
                Download printable QR tent cards for every table. Scanning automatically assigns the customer's table number.
              </p>
            </div>
          </div>
        </div>
        <TutorialImage filename="live-tables.png" alt="Live Tables Occupancy Screen" />
      </section>

      {/* 6. Analytics */}
      <section className="space-y-6 bg-muted/30 p-8 rounded-3xl border">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center shrink-0">
            <TrendingUp className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">6. Advanced Sales Analytics</h2>
            <p className="text-sm text-muted-foreground mt-1">Financial insights and top seller leaderboards.</p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            Track daily revenue trends, best-selling dishes leaderboard, revenue breakdown by category, and detailed order statistics to maximize profitability.
          </p>
        </div>
        <TutorialImage filename="analytics.png" alt="Sales Analytics Dashboard" />
      </section>

      {/* 7. DINOVA AI Analyst */}
      <section className="space-y-6 bg-muted/30 p-8 rounded-3xl border">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0">
            <Brain className="size-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">7. DINOVA AI Analyst</h2>
            <p className="text-sm text-muted-foreground mt-1">AI-powered restaurant business intelligence & growth strategy engine.</p>
          </div>
        </div>

        <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground">
          <p>
            DINOVA AI Analyst is your advanced business intelligence engine, purpose-built for restaurants.
            It combines deterministic analytics (revenue, orders, product classifications, anomaly detection)
            with AI-powered strategic advice from leading language models.
          </p>
        </div>

        <TutorialImage filename="ai-analyst.png" alt="DINOVA AI Analyst Intelligence Dashboard" />

        <div className="space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Sparkles className="size-5 text-violet-500" />
            Key Capabilities
          </h3>
          <ul className="space-y-3 list-none pl-0">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Deep AI Analysis:</strong> Click the &ldquo;AI Analysis&rdquo; button to generate a comprehensive executive summary, key observations with FACT/INTERPRETATION labels, growth strategies with tactical action steps, and a prioritized action checklist.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Ask DINOVA AI:</strong> Click &ldquo;Ask AI&rdquo; to open the conversational advisor. Ask questions like &ldquo;Why did sales change?&rdquo;, &ldquo;What should I promote?&rdquo;, or &ldquo;How to increase AOV?&rdquo; and receive a structured consulting report with data-backed recommendations.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Product Intelligence:</strong> Every product is automatically classified as STAR, REVENUE DRIVER, GROWTH, STABLE, EMERGING, AT RISK, LOW SELLER, or DEAD based on revenue share, unit volume, and growth trajectory.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Day &amp; Time Patterns:</strong> Discover your strongest and weakest days, peak revenue hours, and time-of-day performance buckets (Breakfast, Lunch, Afternoon, Evening, Dinner, Late Night).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Opportunities &amp; Action Center:</strong> AI-detected revenue opportunities, product bundling suggestions, and a prioritized action checklist with effort/impact scoring.
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <MessageSquare className="size-5 text-violet-500" />
            How to Use
          </h3>
          <ol className="space-y-3 list-none pl-0">
            <li className="flex items-start gap-3">
              <span className="size-6 rounded-full bg-violet-500/10 text-violet-600 font-bold text-xs flex items-center justify-center shrink-0">1</span>
              <span>Navigate to <strong>AI Analyst</strong> from the sidebar menu. The deterministic analytics dashboard loads automatically with your KPI cards, revenue data, and product intelligence.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="size-6 rounded-full bg-violet-500/10 text-violet-600 font-bold text-xs flex items-center justify-center shrink-0">2</span>
              <span>Select your <strong>analysis period</strong> (7, 14, 30, 60, or 90 days) using the period selector dropdown.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="size-6 rounded-full bg-violet-500/10 text-violet-600 font-bold text-xs flex items-center justify-center shrink-0">3</span>
              <span>Click <strong>&ldquo;AI Analysis&rdquo;</strong> to generate an AI-powered executive summary with observations, strategies, and action items. The elapsed time counter shows real-time progress.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="size-6 rounded-full bg-violet-500/10 text-violet-600 font-bold text-xs flex items-center justify-center shrink-0">4</span>
              <span>Use the <strong>tab navigation</strong> to explore Overview, Menu Intelligence, Day &amp; Time, Opportunities, and Action Center sections.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="size-6 rounded-full bg-violet-500/10 text-violet-600 font-bold text-xs flex items-center justify-center shrink-0">5</span>
              <span>Click <strong>&ldquo;Ask AI&rdquo;</strong> to open the conversational advisor. Type your question or select a suggested prompt, then receive a detailed consulting report.</span>
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4">
          <h4 className="font-bold text-sm flex items-center gap-2 text-violet-700 dark:text-violet-400 mb-2">
            <Target className="size-4" />
            Plan Availability
          </h4>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>• <strong>Pro Plan:</strong> Deterministic analytics dashboard + 5 Ask AI queries per day</li>
            <li>• <strong>Enterprise Plan:</strong> Full AI Analysis + unlimited Ask AI + Monthly Reports + Pricing Simulations</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
