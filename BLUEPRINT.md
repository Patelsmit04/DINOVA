# DINOVA — Complete System Architecture & Operational Blueprint

> **System Designation**: Production-Grade Multi-Tenant Restaurant OS & Growth Intelligence Platform  
> **Core Tech Stack**: Next.js 16 (App Router / Turbopack), React 19, TypeScript, Prisma ORM, SQLite / PostgreSQL, Tailwind CSS, Lucide Icons, Web Audio API, Server-Sent Events (SSE).

---

## 1. High-Level System Architecture & Operating Principles

DINOVA is a modern, full-stack digital operating system designed for dining establishments, cafes, bars, and cloud kitchens. The platform unifies:
1. **Zero-App Customer Experience**: Instant digital menu access via QR codes, live table dining sessions, multi-round ordering, live visual order status tracking, and multi-rail UPI/digital bill settlement with 0% gateway commission.
2. **Real-Time Admin Operations**: Kitchen Display System (KDS) with synthesized audio chimes, interactive floor plan and live table synchronization, instant menu catalog management with image pipelines, dynamic discount/tax engines, and hardware thermal receipt generation (80mm/58mm).
3. **AI Analyst Intelligence**: Autonomous sales analytics, cross-sell item pairing algorithms (Apriori basket analysis), price elasticity simulation, revenue run-rate forecasting, and natural language executive consulting powered by OpenRouter & Hugging Face.
4. **Superadmin Multi-Tenant Governance**: Restaurant tenant provisioning, subscription lifecycle management (Starter ₹149, Pro ₹249, Enterprise ₹299), usage quota enforcement, and disaster recovery backup/restore tools.

```mermaid
graph TD
    Cust[Customer Smartphone] -->|Scan Table QR| Menu[Digital Menu /order/slug]
    Menu -->|Place Order| OrderAPI[/api/orders]
    OrderAPI -->|Create Order & Bill| DB[(Database / Prisma)]
    OrderAPI -->|Emit SSE Event| SSEStream[/api/orders/stream]
    OrderAPI -->|WhatsApp Dispatch| WAPI[WhatsApp Cloud / Web]
    
    SSEStream -->|Live Broadcast| AdminOrders[Admin KDS /admin/orders]
    SSEStream -->|Floor Sync| LiveTables[Live Tables /admin/live-tables]
    
    Cust -->|Live Status| TrackPage[/track/token]
    Cust -->|View & Pay| BillPage[/bill/token]
    BillPage -->|Payment Verification| PaymentAPI[/api/bill/token/payment-intent]
    PaymentAPI -->|Alert Cashier| AdminOrders
    
    AdminOrders -->|Status Transitions| OrderUpdate[/api/orders/id]
    OrderUpdate -->|Audio Alert & Push| TrackPage
    
    Admin[Restaurant Management] -->|Consult AI| AIAnalyst[/admin/ai-analyst]
    AIAnalyst -->|Deterministic Math| StatsEngine[Analytics Engine]
    StatsEngine -->|Synthesis| LLM[OpenRouter / HuggingFace]
```

---

## 2. Complete Page & Route Directory

### 2.1 Public & Onboarding Pages
| Route | Page Name | Primary Purpose & Key Features |
| :--- | :--- | :--- |
| `/` | Landing Page | Brand showcase, live product demos, feature highlights, pricing plans, and call-to-action to register. |
| `/welcome` | Merchant Visual Walkthrough | Ultra-premium 8-chapter interactive product showcase: live smartphone menu simulator, KDS workstation preview, UPI settlement card, thermal receipt toggle (80mm/58mm), 4-min onboarding checklist, interactive ROI savings calculator, transparent subscription tiers, and FAQ accordion. |
| `/get-started` | Rapid Setup Wizard | Interactive 4-step setup checklist wizard (Shop Profile, First Category, First Product, QR Code & Launch). |
| `/login` | Staff / Admin Sign In | Secure email & password authentication with "Remember Me" and password recovery. |
| `/login/forgot-password` | Password Recovery | Reset link dispatch via email with secure token-based verification. |
| `/admin/signup` | Restaurant Registration | Provision new restaurant tenant: business name, unique URL slug, WhatsApp number, email, and password. |
| `/privacy` | Privacy Policy | Legal documentation regarding data privacy, customer phone numbers, and transactional records. |
| `/terms` | Terms of Service | Commercial terms, subscription billing rules, and platform usage acceptable policy. |

---

### 2.2 Customer Pages (Zero Install / PWA Ready)
| Route | Page Name | Primary Purpose & Key Features |
| :--- | :--- | :--- |
| `/[slug]` or `/order/[slug]` | Digital Menu & Ordering | Responsive mobile-first menu, table detection (`?table=X`), search, veg/non-veg dietary filters, cart drawer, checkout modal, customer notes, active bill session bar, repeat order button, call staff trigger, and top-seller ranked badges (`#1`, `#2`, `#3`). |
| `/track/[token]` | Live Order Tracker | Real-time visual progress stepper (Pending → Accepted → Preparing → Ready → Served → Completed), dual-tone Web Audio chimes on progress, direct invoice link, dynamic table info. |
| `/bill/[token]` | Bill & Settlement | Itemized breakdown of all orders for the table, tax breakdown (CGST/SGST/VAT), discount details, UPI deep-links (GPay, PhonePe, Paytm, BHIM, CRED), copy UPI ID, payment confirmation request, staff alert. |
| `/bill/[token]/print` | Clean Thermal Receipt | Monospaced, ink-efficient print layout formatted for 58mm and 80mm ESC/POS thermal printers. |

---

### 2.3 Restaurant Admin Dashboard (`/admin/*`)
| Route | Page Name | Primary Purpose & Key Features |
| :--- | :--- | :--- |
| `/admin` | Executive Overview | Quick metric cards (Today's Revenue, Active Orders, Average Ticket, Active Tables), sales trend chart, and recent orders feed. |
| `/admin/orders` | Live Orders & KDS | Operational command center: multi-tab filtering (All, Active, Pending, Preparing, Ready, Served, Completed, Cancelled), Newest First vs Active First sorting, mobile one-tap quick status advance, payment settlement (Cash/Card/Online/UPI approval), manual order modal, full-screen KDS mode, thermal print & PDF invoice triggers, audio chime test. |
| `/admin/live-tables` | Floor Plan & Tables | Visual floor grid with real-time occupancy. Color states: Emerald (Occupied), Amber Pulsing (UPI Payment Verification Requested), Gray (Empty). Table inspection modal, itemized table summary, one-click payment settlement & table release. Dynamic auto-expansion for custom table numbers (e.g., Table 12, Takeaway, Patio). |
| `/admin/categories` | Menu Categories | Category hierarchy manager: add/edit categories, icon picker, description, drag/order, active/inactive visibility switch. |
| `/admin/products` | Dish Catalog | Complete menu catalog: search, category filtering, stock availability toggle (`isAvailable`), add/edit modal with image upload (Base64 & Cloud), food type badge (`VEG`, `NON_VEG`, `VEGAN`, `EGG`, `NA`), authoritative price, description, and top-item ranking tags (`#1`, `#2`, `#3`). Magic Import AI ingestion. |
| `/admin/ai-menu` | AI Menu Studio | Text-to-Menu prompt generation engine and visual menu OCR import. Automatically transforms photos or descriptions into structured categories and dishes. |
| `/admin/taxes` | Tax & Charges Engine | GST/VAT/Service Charge configuration: fixed amount vs percentage rules, entire bill vs itemized application, active/inactive state. |
| `/admin/qr` | QR Code Studio | Table-specific QR generator with high-res SVG/PNG export, print-ready table tent/standee templates, customizable restaurant logo in QR center. |
| `/admin/ai-analyst` | DINOVA AI Analyst | Autonomous restaurant intelligence: executive KPI cards, natural language AI chat interface, pairing matrix (affinity analysis), pricing elasticity simulation, category profitability breakdown, 30-day revenue forecasting, dynamic targets tracker, monthly executive report generator. |
| `/admin/analytics` | Sales & Growth Analytics | Historical performance charts: daily/weekly/monthly revenue, hourly order heatmaps, top-grossing items, average order size trends. |
| `/admin/settings` | Restaurant Settings | Business identity (Name, Slug, Address, Phone, WhatsApp, Logo), floor configuration (Number of tables), UPI payment settings (VPA ID, Payment QR image), order delivery modes (Save to DB, WhatsApp dispatch), password change, security credentials. |
| `/admin/billing` | Subscription & Billing | Active tier badge (Free Trial, Starter ₹149, Pro ₹249, Enterprise ₹299), monthly order quota usage meter, grace period countdown, Razorpay/Stripe checkout trigger, historical tax invoices. |
| `/admin/tutorial` | Interactive Guide | Comprehensive in-app documentation with visual screenshots, workflow guides, operational best practices, and troubleshooting tips. |

---

### 2.4 Superadmin Portal (`/superadmin`)
| Route | Page Name | Primary Purpose & Key Features |
| :--- | :--- | :--- |
| `/superadmin` | Superadmin Command & Directory | Unified multi-tenant portal: platform ARR, total shops, active subscriptions, plus integrated merchant directory with live search, suspension toggle, subscription override, plan assignment, and one-click impersonation login. |
| `/api/admin/backup` | Database Snapshot | One-click JSON backup export of all shops, menus, orders, and configuration records. |
| `/api/admin/restore` | Database Restore | Disaster recovery ingestion endpoint to restore data integrity. |

---

## 3. Subscription & Commercial Model

DINOVA operates on a flat, transparent monthly SaaS model with **0% commission** on restaurant food sales:

```
+-----------------------------------------------------------------------------------------------------+
| PLAN            | PRICE      | DEVICE / TABLE LIMITS (⚡)       | INCLUDED FEATURES (✓)               |
+-----------------------------------------------------------------------------------------------------+
| Starter         | ₹149 / mo  | • Up to 10 Table QR Codes       | • Digital Menu & WhatsApp Orders    |
|                 |            | • 1 Concurrent Device           | • KDS (Kitchen Display System)      |
|                 |            |                                 | • Basic Product Insights            |
+-----------------+------------+---------------------------------+-------------------------------------+
| Pro             | ₹249 / mo  | • Up to 25 Table QR Codes       | • Digital Menu & WhatsApp Orders    |
|                 |            | • 2 Concurrent Devices          | • KDS (Kitchen Display System)      |
|                 |            |                                 | • Advanced Sales & Revenue Analytics|
|                 |            |                                 | • Custom Tax Configurations         |
+-----------------+------------+---------------------------------+-------------------------------------+
| Enterprise      | ₹299 / mo  | • Unlimited Table QR Codes      | • Digital Menu & WhatsApp Orders    |
| (MOST POPULAR)  |            | • 5 Concurrent Devices          | • KDS Mode & Live Table Map         |
|                 |            |                                 | • Advanced Sales & Revenue Analytics|
|                 |            |                                 | • Custom Tax Configurations         |
|                 |            |                                 | • Priority 24/7 Support             |
+-----------------------------------------------------------------------------------------------------+
```

- **Free Trial**: 14-day full feature trial on all tiers without credit card lock.
- **Direct Payouts**: 100% of diner UPI/card payments settle directly into the merchant's bank account with zero platform deduction.

---

## 4. End-to-End Customer Workflow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant M as Digital Menu (/order/slug)
    participant O as Order API (/api/orders)
    participant S as Server Session (/api/orders/session)
    participant T as Track Page (/track/token)
    participant B as Bill Page (/bill/token)
    actor K as Kitchen / Admin

    C->>M: Scans Table QR Code (?table=4)
    M-->>C: Loads Restaurant Menu & Identifies Table 4
    C->>M: Adds items to cart, specifies custom notes
    C->>M: Enters Name & Phone, taps "Place Order"
    M->>O: POST /api/orders (Authoritative Pricing & Tax Calc)
    O-->>M: Returns orderId, trackingToken, billToken
    M->>C: Opens WhatsApp (if enabled) & saves session to LocalStorage
    M->>C: Displays persistent "Your Active Bill: ₹XX.XX [Preview Bill]" bar
    
    C->>T: Taps "Track Order" or visits /track/[token]
    T->>O: Auto-polls order status every 3.5s
    K->>O: Kitchen updates status: ACCEPTED -> PREPARING -> READY -> SERVED
    O-->>T: Plays crystal 2-tone audio chime & updates visual stepper
    
    C->>B: Taps "Preview Bill" or visits /bill/[token]
    B->>O: Consolidates all orders for Table 4 under same active bill
    B-->>C: Displays itemized receipt, taxes, and UPI payment buttons
    C->>B: Taps "Pay via GPay / PhonePe" or scans on-screen QR
    C->>B: Taps "I Have Paid" (Submits verification intent)
    B->>K: Live notification: Table 4 is verifying payment
    K->>B: Cashier clicks "Approve Payment" -> Bill marked PAID
    B-->>C: Displays animated Green Checkmark "Payment Confirmed"
```

### Detailed Customer Interface Controls & Elements:
1. **Sticky Header**: Restaurant logo, business name, active table badge (`Table 4`), instant search bar, category quick-scroll pill navigation.
2. **Food Type Filters**: Quick toggle filters for `All`, `Veg` (Green dot), `Non-Veg` (Red dot), `Egg` (Yellow dot), `Vegan`.
3. **Dish Card**:
   - High-res dish thumbnail with lazy loading and top-seller badge (`#1`, `#2`, `#3`).
   - Title, authoritative price, category label.
   - Expandable description with allergen/spice info.
   - Interactive quantity controller: `+ Add` button transforms into `[-] [Quantity] [+]` counter with haptic feedback.
4. **Active Dining Session Bar**:
   - Floats above the navigation bar when active orders exist.
   - Displays real-time running bill total (`₹540.00`) and green animated live sync beacon.
   - `Preview Bill` button: routes directly to `/bill/[token]` without disrupting the browsing experience.
5. **Cart Drawer**:
   - Slide-up bottom sheet triggered by the floating cart pill.
   - Itemized list with item quantity steppers, item totals, and clear cart button.
   - Customer input fields: Name, Phone Number, Table Number (auto-filled from QR), Delivery Address (if takeaway), Cooking Notes / Instructions.
   - Order submission CTA: authoritatively calculates subtotal, tax breakdown, and grand total.
6. **Live Tracker Screen (`/track/[token]`)**:
   - Visual 6-stage vertical progress tracker with icon badges:
     - `Pending`: Kitchen received order.
     - `Accepted`: Chef confirmed ticket.
     - `Preparing`: Food currently on the grill/pan.
     - `Ready`: Plated and waiting for runner.
     - `Served`: Dish delivered to table.
     - `Completed`: Meal concluded and settled.
   - Audio Engine: Dual-tone synthesized chime (E5 + B5 frequencies) triggered dynamically when status progresses.
   - Action Links: `View Invoice / Bill` button and `Order More Items` navigation link.
7. **Settlement Screen (`/bill/[token]`)**:
   - Header with restaurant branding, GSTIN, address, and timestamp.
   - Consolidated order items list with quantities and prices.
   - Tax breakdown table (e.g., CGST 2.5%, SGST 2.5%, Service Charge).
   - UPI Deep-Link Grid: One-tap buttons launching native apps: Google Pay, PhonePe, Paytm, BHIM, CRED.
   - Interactive UPI ID box with one-click `Copy UPI ID` button.
   - Dynamic Payment QR Code: Pre-loaded with exact bill amount, payee name, and bill reference.
   - `I Have Paid` confirmation button: alerts the cashier to verify the bank transaction.
   - `Call Staff` button: immediately sends a chime and alert to the admin dashboard.
   - `Download PDF` and `Print Receipt` buttons.

---

## 5. End-to-End Admin & Kitchen Workflow

```mermaid
stateDiagram-v2
    [*] --> PENDING: Order placed by customer or admin modal
    PENDING --> ACCEPTED: Admin clicks "Accept"
    ACCEPTED --> PREPARING: Kitchen clicks "Prepare"
    PREPARING --> READY: Chef marks "Ready"
    READY --> SERVED: Server marks "Served"
    SERVED --> COMPLETED: Cashier marks "Paid" or settles bill
    
    PENDING --> CANCELLED: Admin cancels ticket
    ACCEPTED --> CANCELLED: Kitchen cancels ticket
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### 5.1 Live Orders Manager (`/admin/orders`)
1. **Header Control Strip**:
   - **Total Orders Counter**: Displays current order volume.
   - **Sort Toggle**:
     - `Newest First` (*Default*): Orders maintain strict chronological placement. Order #45 stays right under the admin's thumb as it progresses, eliminating jumping cards.
     - `Active First`: Groups open orders at the top by operational priority (`Pending` → `Preparing` → `Ready`).
   - **Create Manual Order Button**: Opens rapid POS modal for walk-in or phone orders.
   - **KDS Mode Toggle**: Transforms the interface into high-contrast, card-grid kitchen display mode suitable for wall-mounted kitchen monitors.
2. **Filter Tabs Bar**:
   - Tabs: `All Orders`, `Active Orders` (with live pulse beacon and counter), `Pending`, `Accepted`, `Preparing`, `Ready`, `Served`, `Completed`, `Cancelled`.
   - Each tab includes real-time counter pills showing ticket volume.
3. **Interactive Order Card (Accordion)**:
   - **Collapsed Header**: Order number (`#42`), table badge (`Table 3`), customer name, grand total (`₹850.00`), time ago badge (`2 min ago`), quick-action advance button (`Accept` / `Prepare` / `Ready` / `Serve`), and expand/collapse chevron.
   - **Expanded Body**:
     - Item list with quantity badges, item names, and unit prices.
     - Customer phone number with click-to-call link.
     - Customer cooking notes / special requests in highlighted alert box.
     - Stage transition buttons: full sequence allowing single-click progression or cancellation.
     - Payment section: Displays current settlement state. One-click buttons to mark paid via `Cash`, `Card`, or `Online`.
     - Action toolbar: `Track` (opens customer tracking view in new tab), `View Bill` (opens invoice), `PDF` (downloads PDF invoice), `Print` (thermal slip print), `Test Alert` (audits kitchen bell).

---

### 5.2 Floor Plan & Live Tables (`/admin/live-tables`)
1. **Header Strip**:
   - Real-time Floor Title and operational summary.
   - `Live Sync` pill with green pulsing beacon.
   - `Refresh` button with rotation spinner during re-fetching.
2. **Dynamic Table Grid**:
   - Displays all tables configured for the shop plus any dynamically active tables (e.g., Table 1 through Table 20, plus non-numeric tables like "Takeaway" or "Terrace").
   - **Visual Table States**:
     - **Occupied Table (Emerald)**: Active dining session in progress. Displays table number, active bill total (`₹1,240.00`), and current kitchen status badge (`PREPARING` / `SERVED`).
     - **Payment Verification Table (Amber Pulsing)**: Customer has initiated digital payment and clicked "I Have Paid". Card pulses with warning border and animated "VERIFY UPI" badge.
     - **Vacant Table (Muted Gray)**: Available for new guests. Displays "Empty".
3. **Table Inspection Modal**:
   - Triggered by clicking any occupied table.
   - Header with table number, bill number, and seating duration.
   - Comprehensive itemized ticket list of all orders combined under this table.
   - Tax breakdown and bill grand total.
   - Payment method selector (`ONLINE`, `CASH`, `CARD`).
   - `Approve Payment (Mark Paid)` button: immediately completes all open orders on the table, marks the bill as PAID, and clears the table back to vacant state.
   - `Print Receipt` and `View Bill` action links.

---

### 5.3 Catalog & Menu Studio (`/admin/products` & `/admin/categories`)
1. **Category Management**:
   - Create, rename, reorder, or delete menu categories.
   - Custom emoji/icon mapping and active visibility toggles.
2. **Product Catalog**:
   - Table and card views of all items.
   - Instant search and category filter pills.
   - **One-Click In-Stock Switch**: Instantly toggle `isAvailable` on any dish. When turned off, the item displays as "Sold Out" on customer menus in real-time.
   - **Add / Edit Dish Modal**: Name, category dropdown, price (₹), description, food type selector (`VEG`, `NON_VEG`, `EGG`, `VEGAN`), and image upload (supports direct camera capture, file upload, and automatic Base64 encoding for reliable Vercel serverless persistence).
   - **Magic Import**: AI-powered ingestion allowing bulk entry from menus or spreadsheets.
3. **AI Menu Studio (`/admin/ai-menu`)**:
   - Natural language menu generator: enter "Italian Bistro with 10 pizzas and 5 pastas" to automatically scaffold categories, dishes, prices, and descriptions.
   - Photo OCR menu importer: upload photos of physical menus to digitize the entire catalog in seconds.

---

## 6. DINOVA AI Analyst Subsystem

The DINOVA AI Analyst is a production-grade restaurant analytics and strategic growth intelligence engine. It combines **deterministic statistical computation** with **speed-optimized LLM synthesis** (via OpenRouter and Hugging Face).

```mermaid
graph TD
    Raw[Raw Orders & Bills Database] --> Engine[Deterministic Analytics Engine]
    Engine --> Rev[Revenue & Run-Rate Engine]
    Engine --> Pair[Apriori Basket Pairing Engine]
    Engine --> Cat[Category Profitability Matrix]
    Engine --> Elast[Pricing Elasticity Simulator]
    Engine --> Fore[30-Day Trend Forecasting]
    
    Rev & Pair & Cat & Elast & Fore --> Snapshot[Consolidated Metrics Snapshot]
    Snapshot --> LLMOrch[Speed-Optimized Orchestrator]
    LLMOrch --> Cache{Query Cached?}
    Cache -- Yes --> Out[Instant Answer < 50ms]
    Cache -- No --> Model[OpenRouter / Hugging Face Stream]
    Model --> Out
```

### Core Analyst Modules & Visual Capabilities:
1. **Executive KPI Ribbon**:
   - `Total Revenue`: Gross earnings with day-over-day growth percentages.
   - `Order Volume`: Total orders processed and ticket velocity.
   - `Average Order Value (AOV)`: Spend per ticket.
   - `Projected Monthly Run-Rate`: Projected month-end revenue based on historical velocity.
2. **Natural Language Consultation Interface**:
   - Chat input allowing restaurant owners to ask complex questions in plain English (e.g., *"What are my top 3 dish combinations on weekends?", "If I raise burger prices by 10%, what happens to margin?", "Which dishes have declining repeat rates?"*).
   - Pre-configured strategic prompt chips: *Revenue Trends*, *Top Pairings*, *Pricing Simulation*, *Cost Optimization*.
   - Markdown-rendered responses with bold callouts, tables, and bulleted action steps.
3. **Autonomous Recommendation Feed**:
   - High-impact insight cards categorized by tag: `Revenue`, `Menu Engineering`, `Inventory`, `Operations`.
   - Each card contains: Observation, Data Evidence, Projected Financial Impact (e.g., `+₹18,500/month`), and an actionable execution button.
4. **Item Basket & Cross-Sell Matrix**:
   - Calculates statistical association rules: Support, Confidence, and Lift.
   - Identifies high-frequency pairings (e.g., *"Garlic Bread + Cheese Pasta are ordered together in 68% of tickets"*).
   - Generates recommended combo deals and upsell prompts for customer checkout drawers.
5. **Interactive Pricing Elasticity Simulator**:
   - Interactive sliders allowing admin to test price adjustments (-20% to +30%) on specific menu items.
   - Deterministic elasticity models calculate expected demand change, gross revenue variance, and net margin impact.
6. **Monthly Executive Report Generator**:
   - One-click compilation of complete monthly restaurant performance.
   - Exports formatted audit summary suitable for restaurant owners and investors.

---

## 7. Real-Time Event & Synchronization Architecture

DINOVA guarantees zero noticeable lag between customer devices, kitchen screens, and cashier dashboards using a multi-tiered resilience pipeline:

```
[Layer 1: Server-Sent Events (SSE)] -> /api/orders/stream (Instant event push)
       │ (if disconnected or proxy buffered)
[Layer 2: Rapid Polling Engine]    -> /api/admin/live-tables (2.5s) & /api/orders (3.5s) & /api/track/[token] (3.5s)
       │ (if tab backgrounded or mobile sleeping)
[Layer 3: Visibility Reconciliation] -> window.onfocus & document.visibilitychange
       │ (if server read-replica lag occurs)
[Layer 4: Optimistic Protection]   -> recentlyUpdatedRef keeps UI in sync for 6 seconds
```

### Resilience Features:
- **Serverless SSE Auto-Recovery**: Reconnects automatically with progressive backoff when cloud proxies (e.g., Vercel) close idle HTTP connections.
- **Universal Multi-Identifier Token Resolution**: API endpoints `/api/track/[token]` and `/api/bill/[token]` resolve requests whether the URL contains:
  1. An Order `trackingToken`
  2. An Order `id` (CUID)
  3. A numeric `orderNumber` (e.g., `42`)
  4. A Bill `token`
  5. A Bill `id`
  6. A Bill `billNumber` (case-insensitive: `DIN-00001` or `din-00001`)
  7. A Table identifier (`Table 4`, `4`, `takeaway`)
- **On-Demand Bill Synthesis**: If a customer or cashier accesses an order that has not yet been linked to a Bill, the server dynamically generates the bill record on-demand, eliminating 404 "Order Not Found" or "Could Not Load Bill" screens.

---

## 8. Deterministic Financial & Billing Calculation Engine

All currency, tax, and discount computations are performed authoritatively on the server inside [src/lib/billing-calc.ts](file:///c:/Users/Smit%20Patel/DINOVA/src/lib/billing-calc.ts) to prevent client-side price tampering.

### Calculation Rules:
$$\text{Item Total} = \text{Verified Price} \times \text{Quantity}$$
$$\text{Subtotal} = \sum \text{Item Totals}$$
$$\text{Discounted Subtotal} = \max(0, \text{Subtotal} - \text{Discount Amount})$$
$$\text{Tax Amount}_i = \begin{cases} \text{Discounted Subtotal} \times \left(\frac{\text{Tax Rate}_i}{100}\right) & \text{if Percentage} \\ \text{Tax Value}_i & \text{if Fixed Amount} \end{cases}$$
$$\text{Grand Total} = \text{Discounted Subtotal} + \sum \text{Tax Amounts}$$

- **Multi-Order Table Consolidation**: When multiple orders are placed from the same table during a dining window (2.5 hours), they automatically consolidate into a single unified Bill.
- **Authoritative Database Pricing**: Even if client payloads submit modified prices, the order creation handler queries the `Product` table in the database and enforces authoritative catalog pricing.

---

## 9. Hardware & Receipt Printing Architecture

DINOVA natively supports thermal receipt printers and standard document printers without requiring proprietary vendor drivers:

1. **Standard 80mm ESC/POS Thermal Printers**:
   - Formatted for kitchen KOT slips and customer checkout bills.
   - Monospace table layout with bold header, item quantities, pricing columns, and tax breakdown.
2. **Compact 58mm Thermal Printers**:
   - Formatted for mobile Bluetooth belt printers and small countertop devices.
   - Compact column width with auto-wrapping descriptions and clean cut lines.
3. **Desktop A4 Document Printing**:
   - Table QR standee sheets with high-resolution vector QR graphics and branding.
   - Comprehensive tax invoices and monthly executive profit-and-loss reports.
4. **Connection Protocols**:
   - Direct USB Wired POS terminals.
   - Bluetooth 5.0 pairing on Android/iOS tablets.
   - Local WiFi network raw socket printing.

---

## 10. Database Schema & State Matrix

```mermaid
erDiagram
    Shop ||--o{ Product : owns
    Shop ||--o{ Category : organizes
    Shop ||--o{ Tax : applies
    Shop ||--o{ Order : processes
    Shop ||--o{ Bill : issues
    Shop ||--o| Subscription : maintains
    
    Category ||--o{ Product : contains
    Bill ||--o{ Order : consolidates
    Order ||--o{ OrderStatusEvent : logs
```

### Core Database Entities:
1. **Shop**: Tenant record holding restaurant credentials, slug, branding (logo, business name), contact details, table count, UPI configuration, and delivery preferences.
2. **Category**: Organizational buckets for products with display order and active status.
3. **Product**: Menu item record with name, authoritative price, category link, food type (`VEG`, `NON_VEG`, `VEGAN`, `EGG`, `NA`), availability flag, and image URL.
4. **Order**: Transactional ticket storing order number, table number, customer name, phone, stringified JSON items array, subtotal, tax breakdown JSON, grand total, status, and tracking token.
5. **Bill**: Consolidated financial invoice storing bill number (`DIN-00001`), table number, payment status (`UNPAID`, `PENDING_VERIFICATION`, `PAID`), payment method (`CASH`, `CARD`, `ONLINE`), discount details (`discountType`, `discountValue`, `discountAmount`, `discountNote`), paid amount, and token.
6. **OrderStatusEvent**: Audit log tracking state changes (`PENDING` → `ACCEPTED` → `PREPARING` → `READY` → `SERVED` → `COMPLETED`) with `fromStatus`, `status`, `actor` (`CUSTOMER`, `STAFF`, `ADMIN`, `SYSTEM`), reason, and timestamps.
7. **Subscription**: Billing tier details (`FREE`, `STARTER`, `PRO`, `ENTERPRISE`), expiration date, grace period, and quota limits.

---

## 11. Micro-Interactions, Audio Cues & Operational Nuances

1. **Synthesized Web Audio Audio Alerts**:
   - Uses native browser `AudioContext` without requiring external MP3 files.
   - Customer Tracker synthesizes a gentle two-tone chime (D5: 587.33Hz followed by A5: 880Hz) on status progression.
   - Kitchen KDS synthesizes a bright two-tone bell chime (E5: 659.25Hz followed by B5: 987.77Hz) on new orders and status updates.
2. **Visual Table Indicators**:
   - Vacant tables display neutral borders.
   - Occupied tables show emerald glow with real-time grand totals.
   - Tables with pending payment verification exhibit high-visibility amber pulsing animations and bouncing badges.
3. **Mobile Haptics & Body Scroll-Locking**:
   - Modal dialogs, drawer menus, and checkout sheets automatically engage body scroll-locking to prevent background page rubber-banding on iOS Safari and Android Chrome.
4. **Thermal Printer Formatting**:
   - Receipt printing routes generate clean, high-contrast monospace tables formatted to standard 58mm / 80mm widths with automatic cut spacing.

---

## 12. Summary Blueprint Map

| Subsystem | Primary User | Core Routes | Key Technology |
| :--- | :--- | :--- | :--- |
| **Storefront & Menu** | Diner / Customer | `/[slug]`, `/order/[slug]` | Next.js Client Components, LocalStorage Dining Sessions, Cart Engine, Top-3 Ranked Badges |
| **Live Order Tracking** | Diner / Customer | `/track/[token]` | Server Auto-Polling, Web Audio API, Stepper Animation |
| **Digital Invoice & UPI** | Diner / Customer | `/bill/[token]`, `/bill/[token]/print` | UPI Deep-Links, Dynamic QR Code, Thermal ESC/POS Print CSS |
| **KDS & Kitchen Display** | Kitchen / Cook | `/admin/orders` | Fullscreen Grid Mode, Real-Time Audio Bells, One-Tap Status Advance |
| **Floor Plan Management** | Waitstaff / Cashier | `/admin/live-tables` | Server-Sent Events (SSE), 2.5s Polling Engine, Table Consolidation |
| **Menu & Catalog Studio**| Owner / Manager | `/admin/products`, `/admin/ai-menu` | Base64 Upload Pipeline, AI Text-to-Menu Generator, OCR Scanner |
| **Sales & Growth AI** | Owner / Executive | `/admin/ai-analyst`, `/admin/analytics` | Apriori Pairing Math, Price Elasticity Models, OpenRouter / Hugging Face |
| **Multi-Tenant Platform**| Superadmin | `/superadmin` | Tenant Impersonation, Global Quota Controls, Disaster Recovery |
| **Merchant Walkthrough** | Prospect / Merchant| `/welcome`, `/get-started` | 8-Chapter Interactive Simulators, ROI Calculator, Plan Selection |
