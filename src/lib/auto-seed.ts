import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function ensureTablesExist() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Shop" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "slug" TEXT NOT NULL UNIQUE,
        "email" TEXT NOT NULL UNIQUE,
        "password" TEXT NOT NULL,
        "businessName" TEXT NOT NULL,
        "businessType" TEXT NOT NULL DEFAULT 'RESTAURANT',
        "logoUrl" TEXT,
        "phone" TEXT,
        "whatsappNumber" TEXT NOT NULL,
        "gstNumber" TEXT,
        "currency" TEXT NOT NULL DEFAULT 'INR',
        "address" TEXT,
        "upiId" TEXT,
        "bankName" TEXT,
        "bankAccountHolder" TEXT,
        "bankAccountNumber" TEXT,
        "bankIfsc" TEXT,
        "paymentQrImageUrl" TEXT,
        "acceptCash" BOOLEAN NOT NULL DEFAULT true,
        "requireCustomerName" BOOLEAN NOT NULL DEFAULT true,
        "requirePhone" BOOLEAN NOT NULL DEFAULT false,
        "requireTableNumber" BOOLEAN NOT NULL DEFAULT false,
        "requireDeliveryAddress" BOOLEAN NOT NULL DEFAULT false,
        "allowNotes" BOOLEAN NOT NULL DEFAULT true,
        "saveOrdersToDb" BOOLEAN NOT NULL DEFAULT false,
        "orderDeliveryMethod" TEXT NOT NULL DEFAULT 'WHATSAPP',
        "numberOfTables" INTEGER NOT NULL DEFAULT 5,
        "isSuspended" BOOLEAN NOT NULL DEFAULT false,
        "menuIsLive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "resetOtp" TEXT,
        "resetOtpExpiry" DATETIME,
        "acceptedTerms" BOOLEAN NOT NULL DEFAULT false
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Category" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "isVisible" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Product" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "categoryId" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "price" REAL NOT NULL,
        "imageUrl" TEXT,
        "unit" TEXT,
        "foodType" TEXT NOT NULL DEFAULT 'NA',
        "isAvailable" BOOLEAN NOT NULL DEFAULT true,
        "isVisible" BOOLEAN NOT NULL DEFAULT true,
        "stock" INTEGER,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Subscription" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL UNIQUE,
        "plan" TEXT NOT NULL DEFAULT 'FREE',
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "startDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "endDate" DATETIME,
        "graceEndsAt" DATETIME,
        "autoRenew" BOOLEAN NOT NULL DEFAULT false,
        "paymentId" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Tax" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "type" TEXT NOT NULL DEFAULT 'PERCENTAGE',
        "value" REAL NOT NULL,
        "appliesTo" TEXT NOT NULL DEFAULT 'ENTIRE_BILL',
        "categoryId" TEXT,
        "isEnabled" BOOLEAN NOT NULL DEFAULT true,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Bill" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "billNumber" TEXT NOT NULL,
        "tableNumber" TEXT,
        "paymentStatus" TEXT NOT NULL DEFAULT 'UNPAID',
        "paymentMethod" TEXT,
        "paidAmount" REAL,
        "note" TEXT,
        "token" TEXT NOT NULL UNIQUE,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Order" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "orderNumber" INTEGER NOT NULL,
        "trackingToken" TEXT UNIQUE,
        "customerName" TEXT,
        "customerPhone" TEXT,
        "tableNumber" TEXT,
        "deliveryAddress" TEXT,
        "notes" TEXT,
        "items" TEXT NOT NULL,
        "subtotal" REAL NOT NULL,
        "taxBreakdown" TEXT,
        "grandTotal" REAL NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "billId" TEXT,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("billId") REFERENCES "Bill" ("id") ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "OrderStatusEvent" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "orderId" TEXT NOT NULL,
        "shopId" TEXT NOT NULL,
        "status" TEXT NOT NULL,
        "reason" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Notification" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "type" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "tableNumber" TEXT,
        "isRead" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "CustomerOtp" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "email" TEXT NOT NULL,
        "otp" TEXT NOT NULL,
        "expiresAt" DATETIME NOT NULL,
        "verified" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "BillingHistory" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "shopId" TEXT NOT NULL,
        "plan" TEXT NOT NULL,
        "amount" REAL NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'PAID',
        "paymentId" TEXT,
        "description" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
  } catch (e) {
    console.error("Failed to ensure tables exist:", e);
  }
}

export async function ensureDemoShopExists(targetSlug?: string) {
  try {
    await ensureTablesExist();
    const slug = targetSlug || "la-terrazza-demo";

    let shop = await prisma.shop.findFirst({
      where: {
        OR: [
          { slug: slug },
          { email: "demo@gourmet.com" },
        ],
      },
    });

    if (shop) return shop;

    // Create default demo shop
    const hashedPassword = await hashPassword("password123");
    shop = await prisma.shop.create({
      data: {
        businessName: "La Terrazza Fine Bistro",
        slug: "la-terrazza-demo",
        email: "demo@gourmet.com",
        password: hashedPassword,
        whatsappNumber: "+919876543210",
        logoUrl: "/premium_restaurant_logo.png",
        numberOfTables: 12,
      },
    });

    // Enterprise Subscription
    await prisma.subscription.create({
      data: {
        shopId: shop.id,
        plan: "ENTERPRISE",
        status: "ACTIVE",
      },
    });

    // Categories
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

    // Products
    const productsData = [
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
        categoryId: catDesserts.id,
        name: "Classic Venetian Tiramisu",
        description: "Espresso-soaked savoiardi, mascarpone cream & Valrhona dark cocoa dust.",
        price: 390,
        foodType: "VEG",
        imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80",
        stock: 40,
      },
    ];

    for (const p of productsData) {
      await prisma.product.create({ data: p });
    }

    return shop;
  } catch (error) {
    console.error("Auto-seed error:", error);
    return null;
  }
}

export async function ensureUserShopExists(email: string, rawPassword?: string) {
  try {
    await ensureTablesExist();
    let shop = await prisma.shop.findUnique({ where: { email } });
    if (shop) return shop;

    const defaultPassword = rawPassword || (email.toLowerCase() === "psmit045001@gmail.com" ? "SMIT045001" : "password123");
    const hashedPassword = await hashPassword(defaultPassword);
    const namePart = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, " ");
    const businessName = `${namePart.charAt(0).toUpperCase() + namePart.slice(1)} Restaurant`;
    let slug = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "-");

    const existingSlug = await prisma.shop.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    shop = await prisma.shop.create({
      data: {
        businessName,
        slug,
        email,
        password: hashedPassword,
        whatsappNumber: "+919876543210",
        logoUrl: "/premium_restaurant_logo.png",
        numberOfTables: 10,
      },
    });

    await prisma.subscription.create({
      data: {
        shopId: shop.id,
        plan: "ENTERPRISE",
        status: "ACTIVE",
      },
    });

    const catMains = await prisma.category.create({
      data: { shopId: shop.id, name: "Chef's Specials", sortOrder: 1 },
    });

    await prisma.product.create({
      data: {
        shopId: shop.id,
        categoryId: catMains.id,
        name: "Heritage Tomato Burrata Caprese",
        description: "Creamy Artisanal Burrata, heirloom tomatoes, pesto & 12-year aged balsamic drizzle.",
        price: 580,
        foodType: "VEG",
        imageUrl: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=600&q=80",
        stock: 50,
      },
    });

    return shop;
  } catch (error) {
    console.error("User shop auto-creation error:", error);
    return null;
  }
}


