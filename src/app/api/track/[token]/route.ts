import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  if (!token || token === "null" || token === "undefined" || token.trim() === "") {
    return NextResponse.json({ error: "Missing or invalid tracking token" }, { status: 400 });
  }

  const cleanToken = decodeURIComponent(token).trim();
  const isStrictNum = /^\d+$/.test(cleanToken);
  const orderNum = isStrictNum ? parseInt(cleanToken, 10) : NaN;

  const includeConfig = {
    shop: {
      select: {
        businessName: true,
        logoUrl: true,
      },
    },
    statusEvents: {
      orderBy: { createdAt: "asc" as const },
    },
    bill: {
      select: {
        token: true,
        paymentStatus: true,
        billNumber: true,
      },
    },
  };

  // 1. Direct Order resolution by trackingToken, id, orderNumber, or bill attributes
  let order = await prisma.order.findFirst({
    where: {
      OR: [
        { trackingToken: cleanToken },
        { id: cleanToken },
        ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
        { bill: { token: cleanToken } },
        { bill: { id: cleanToken } },
        { bill: { billNumber: cleanToken } },
        { bill: { billNumber: cleanToken.toUpperCase() } },
        { bill: { billNumber: cleanToken.toLowerCase() } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: includeConfig,
  });

  // 2. Fallback: Check if cleanToken refers to a Table Number with active live order
  if (!order) {
    const rawDigits = cleanToken.replace(/[^0-9]/g, "");
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    order = await prisma.order.findFirst({
      where: {
        createdAt: { gte: oneDayAgo },
        OR: [
          { tableNumber: cleanToken },
          ...(rawDigits
            ? [
                { tableNumber: rawDigits },
                { tableNumber: `Table ${rawDigits}` },
                { tableNumber: `table ${rawDigits}` },
              ]
            : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      include: includeConfig,
    });
  }

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(order, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
