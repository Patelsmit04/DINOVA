import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getPlanLimit } from "@/lib/subscription";

const ALLOWED_BUSINESS_TYPES = [
  "RESTAURANT",
  "CAFE_TEA_STALL",
  "BAKERY",
  "CLOUD_KITCHEN",
  "FOOD_TRUCK",
  "DHABA",
];

const ALLOWED_DELIVERY_METHODS = ["WHATSAPP", "DIRECT", "BOTH"];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const shop = await prisma.shop.findUnique({
    where: { id: session.shopId },
    select: {
      businessName: true, businessType: true, logoUrl: true, phone: true,
      whatsappNumber: true, gstNumber: true, currency: true, address: true,
      upiId: true, bankName: true, bankAccountHolder: true, bankAccountNumber: true,
      bankIfsc: true, paymentQrImageUrl: true, acceptCash: true,
      requireCustomerName: true, requirePhone: true, requireTableNumber: true,
      requireDeliveryAddress: true, allowNotes: true, saveOrdersToDb: true, menuIsLive: true,
      orderDeliveryMethod: true, numberOfTables: true,
      subscription: {
        select: { plan: true, status: true, endDate: true, graceEndsAt: true, autoRenew: true },
      },
    },
  });

  return NextResponse.json(shop);
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  const currentShop = await prisma.shop.findUnique({
    where: { id: session.shopId },
    select: {
      subscription: { select: { plan: true } },
    },
  });

  if (!currentShop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const planLimit = getPlanLimit(currentShop.subscription?.plan);

  const updates: Record<string, string | number | boolean | null> = {};

  const setString = (key: string) => {
    if (body[key] === undefined) return;
    if (body[key] === null || body[key] === "") {
      updates[key] = null;
      return;
    }
    updates[key] = String(body[key]);
  };

  const setBoolean = (key: string) => {
    if (body[key] === undefined) return;
    updates[key] = Boolean(body[key]);
  };

  const setRequiredString = (key: string) => {
    if (body[key] === undefined) return;
    const value = String(body[key] || "").trim();
    if (!value) return;
    updates[key] = value;
  };

  setRequiredString("businessName");
  setRequiredString("whatsappNumber");
  setString("logoUrl");
  setString("phone");
  setString("gstNumber");
  setString("currency");
  setString("address");
  setString("upiId");
  setString("bankName");
  setString("bankAccountHolder");
  setString("bankAccountNumber");
  setString("bankIfsc");
  setString("paymentQrImageUrl");

  setBoolean("acceptCash");
  setBoolean("requireCustomerName");
  setBoolean("requirePhone");
  setBoolean("requireTableNumber");
  setBoolean("requireDeliveryAddress");
  setBoolean("allowNotes");
  setBoolean("saveOrdersToDb");
  setBoolean("menuIsLive");

  if (body.businessType !== undefined) {
    const businessType = String(body.businessType);
    if (ALLOWED_BUSINESS_TYPES.includes(businessType)) {
      updates.businessType = businessType;
    }
  }

  if (body.orderDeliveryMethod !== undefined) {
    const method = String(body.orderDeliveryMethod);
    if (!ALLOWED_DELIVERY_METHODS.includes(method)) {
      return NextResponse.json(
        { error: "Invalid order delivery method" },
        { status: 400 }
      );
    }
    updates.orderDeliveryMethod = method;
  }

  if (body.numberOfTables !== undefined) {
    const requestedTables = Number(body.numberOfTables);
    if (!Number.isInteger(requestedTables) || requestedTables < 1) {
      return NextResponse.json(
        { error: "Number of tables must be a whole positive integer (at least 1)" },
        { status: 400 }
      );
    }

    if (planLimit.maxTables !== null && requestedTables > planLimit.maxTables) {
      return NextResponse.json(
        {
          error: `Your plan allows up to ${planLimit.maxTables} tables. Upgrade to increase this limit.`,
        },
        { status: 403 }
      );
    }

    updates.numberOfTables = requestedTables;
  }

  const shop = await prisma.shop.update({
    where: { id: session.shopId },
    data: updates,
  });

  return NextResponse.json(shop);
}
