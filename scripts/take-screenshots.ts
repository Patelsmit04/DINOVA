import { prisma } from "../src/lib/db";
import { SignJWT } from "jose";
import puppeteer from "puppeteer";
import fs from "fs";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dinova-secret-key-change-in-production"
);
const COOKIE_NAME = "dinova-session";

async function run() {
  console.log("Setting up premium shop with extensive product catalog...");

  // Clean up old demo shop if exists
  await prisma.shop.deleteMany({
    where: { email: "demo@gourmet.com" },
  });

  // 1. Create premium shop
  const shop = await prisma.shop.create({
    data: {
      businessName: "La Terrazza Fine Bistro",
      slug: "la-terrazza-demo",
      email: "demo@gourmet.com",
      password: "hashedpassword",
      whatsappNumber: "+919876543210",
      logoUrl: "/premium_restaurant_logo.png",
      numberOfTables: 12,
    },
  });

  // Upgrade shop subscription to ENTERPRISE to unlock Analytics
  await prisma.subscription.upsert({
    where: { shopId: shop.id },
    update: { plan: "ENTERPRISE", status: "ACTIVE" },
    create: { shopId: shop.id, plan: "ENTERPRISE", status: "ACTIVE" },
  });

  // 2. Create 4 Categories
  const catStarters = await prisma.category.create({
    data: { shopId: shop.id, name: "Antipasti & Starters", sortOrder: 1 },
  });
  const catMains = await prisma.category.create({
    data: { shopId: shop.id, name: "Handcrafted Mains", sortOrder: 2 },
  });
  const catDrinks = await prisma.category.create({
    data: { shopId: shop.id, name: "Beverages & Wines", sortOrder: 3 },
  });
  const catDesserts = await prisma.category.create({
    data: { shopId: shop.id, name: "Artisanal Desserts", sortOrder: 4 },
  });

  // 3. Create 16 Products with realistic data & images
  const productsData = [
    // Starters
    {
      shopId: shop.id,
      categoryId: catStarters.id,
      name: "Truffle & Wild Mushroom Arancini",
      description: "Golden risotto spheres, forest mushrooms, melted fontina cheese & black truffle aioli.",
      price: 490,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=600&q=80",
      stock: 35,
    },
    {
      shopId: shop.id,
      categoryId: catStarters.id,
      name: "Heritage Tomato Burrata Caprese",
      description: "Creamy Artisanal Burrata, heirloom tomatoes, pesto & 12-year aged balsamic drizzle.",
      price: 580,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=600&q=80",
      stock: 25,
    },
    {
      shopId: shop.id,
      categoryId: catStarters.id,
      name: "Crispy Calamari Fritti",
      description: "Tender squid rings, roasted garlic aioli, lemon wedge & spicy marinara dip.",
      price: 520,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80",
      stock: 30,
    },
    {
      shopId: shop.id,
      categoryId: catStarters.id,
      name: "Charred Spanish Octopus",
      description: "Grilled octopus tentacle, fingerling potatoes, smoked paprika & lemon emulsion.",
      price: 680,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
      stock: 18,
    },

    // Mains
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Slow-Cooked Tuscan Ragù Pappardelle",
      description: "Wide ribbon pasta, 8-hour braised lamb ragù, fresh rosemary & Parmigiano Reggiano.",
      price: 720,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
      stock: 40,
    },
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Prosciutto Di Parma Wood-Fired Pizza",
      description: "San Marzano sauce, fior di latte mozzarella, 24-month aged prosciutto & wild arugula.",
      price: 790,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80",
      stock: 28,
    },
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Saffron & Jumbo Prawn Risotto",
      description: "Creamy Carnaroli rice, Iranian saffron, grilled jumbo tiger prawns & lemon oil.",
      price: 850,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80",
      stock: 22,
    },
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Quattro Formaggi & Hot Honey Pizza",
      description: "White sourdough base, Mozzarella, Gorgonzola, Scamorza, Parmesan & chili honey.",
      price: 680,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80",
      stock: 32,
    },
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Pan-Seared Chilean Sea Bass",
      description: "Wild sea bass fillet, saffron butter sauce, baby asparagus & confit cherry tomatoes.",
      price: 1250,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=600&q=80",
      stock: 15,
    },
    {
      shopId: shop.id,
      categoryId: catMains.id,
      name: "Prime Angus Filet Mignon",
      description: "8oz Angus tenderloin, truffle garlic butter, wild mushrooms & potato purée.",
      price: 1450,
      foodType: "NON_VEG",
      imageUrl: "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=600&q=80",
      stock: 12,
    },

    // Beverages
    {
      shopId: shop.id,
      categoryId: catDrinks.id,
      name: "Iced Spanish Cortado",
      description: "Single-origin Arabica espresso, sweet condensed milk & cold foam over ice.",
      price: 280,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80",
      stock: 50,
    },
    {
      shopId: shop.id,
      categoryId: catDrinks.id,
      name: "Salted Caramel Cold Brew",
      description: "18-hour slow steep cold brew, house salted caramel syrup & velvety foam.",
      price: 320,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80",
      stock: 45,
    },
    {
      shopId: shop.id,
      categoryId: catDrinks.id,
      name: "Sparkling Blood Orange Granita",
      description: "Sicilian blood orange granita, sparkling tonic & fresh mint sprig.",
      price: 260,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80",
      stock: 60,
    },

    // Desserts
    {
      shopId: shop.id,
      categoryId: catDesserts.id,
      name: "Classic Venetian Tiramisu",
      description: "Espresso-soaked savoiardi, mascarpone cream & Valrhona dark cocoa dust.",
      price: 390,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80",
      stock: 40,
    },
    {
      shopId: shop.id,
      categoryId: catDesserts.id,
      name: "Valrhona Dark Chocolate Ganache Tart",
      description: "70% Dark chocolate ganache tart, sea salt flakes & fresh raspberries.",
      price: 420,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80",
      stock: 25,
    },
    {
      shopId: shop.id,
      categoryId: catDesserts.id,
      name: "Sicilian Pistachio Cannoli Duo",
      description: "Crispy pastry shells stuffed with sweet ricotta cream & crushed Bronte pistachios.",
      price: 350,
      foodType: "VEG",
      imageUrl: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80",
      stock: 30,
    },
  ];

  for (const p of productsData) {
    await prisma.product.create({ data: p });
  }

  const products = await prisma.product.findMany({ where: { shopId: shop.id } });

  // 4. Create 15 Diverse Orders to populate Analytics charts and rankings
  const salesDistribution = [
    { pIdx: 4, qty: 28 }, // Slow-Cooked Tuscan Ragù Pappardelle (Top Seller)
    { pIdx: 0, qty: 32 }, // Truffle & Wild Mushroom Arancini (High volume)
    { pIdx: 5, qty: 22 }, // Prosciutto Di Parma Wood-Fired Pizza
    { pIdx: 1, qty: 19 }, // Heritage Tomato Burrata Caprese
    { pIdx: 9, qty: 14 }, // Prime Angus Filet Mignon (High revenue)
    { pIdx: 6, qty: 16 }, // Saffron & Jumbo Prawn Risotto
    { pIdx: 13, qty: 25 }, // Classic Venetian Tiramisu
    { pIdx: 7, qty: 18 }, // Quattro Formaggi Pizza
    { pIdx: 10, qty: 35 }, // Iced Spanish Cortado (Top beverage volume)
    { pIdx: 8, qty: 10 }, // Pan-Seared Chilean Sea Bass
    { pIdx: 2, qty: 15 }, // Crispy Calamari Fritti
    { pIdx: 11, qty: 20 }, // Salted Caramel Cold Brew
    { pIdx: 14, qty: 12 }, // Valrhona Dark Chocolate Ganache Tart
    { pIdx: 3, qty: 8 },  // Charred Spanish Octopus
  ];

  const orderStatuses = ["COMPLETED", "SERVED", "PREPARING", "ACCEPTED", "COMPLETED", "SERVED"];

  for (let i = 0; i < salesDistribution.length; i++) {
    const item = salesDistribution[i];
    const prod = products[item.pIdx];
    if (!prod) continue;

    const subtotal = prod.price * item.qty;

    await prisma.order.create({
      data: {
        shopId: shop.id,
        orderNumber: i + 101,
        tableNumber: `Table ${(i % 12) + 1}`,
        customerName: `Guest ${(i % 8) + 1}`,
        customerPhone: `98765432${i < 10 ? "0" + i : i}`,
        subtotal: subtotal,
        grandTotal: subtotal,
        status: orderStatuses[i % orderStatuses.length],
        items: JSON.stringify([
          { id: prod.id, name: prod.name, price: prod.price, quantity: item.qty },
        ]),
      },
    });
  }

  // Generate JWT Token for Puppeteer
  const token = await new SignJWT({ shopId: shop.id, email: shop.email })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .setIssuedAt()
    .sign(JWT_SECRET);

  console.log("Launching Puppeteer for high-res screenshot capture...");

  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  await page.setCookie({
    name: COOKIE_NAME,
    value: token,
    domain: "localhost",
    path: "/",
    httpOnly: true,
  });

  if (!fs.existsSync("public/tutorial")) {
    fs.mkdirSync("public/tutorial", { recursive: true });
  }

  const gotoAndScreenshot = async (path: string, filename: string) => {
    await page.goto(`http://localhost:3000${path}`, { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 2000));
    await page.screenshot({ path: `public/tutorial/${filename}` });
    console.log(`Saved public/tutorial/${filename}`);
  };

  await gotoAndScreenshot("/admin", "dashboard.png");
  await gotoAndScreenshot("/admin/ai-menu", "ai-menu.png");
  await gotoAndScreenshot("/admin/categories", "menu-management.png");
  await gotoAndScreenshot("/admin/orders", "orders-kds.png");
  await gotoAndScreenshot("/admin/live-tables", "live-tables.png");
  await gotoAndScreenshot("/admin/analytics", "analytics.png");

  console.log("Cleaning up screenshot demo data...");
  await browser.close();

  await prisma.shop.delete({ where: { id: shop.id } });

  console.log("Multi-product screenshot capture finished cleanly!");
}

run().catch(console.error);
