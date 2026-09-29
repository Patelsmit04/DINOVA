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

  // 1. Direct Order resolution by trackingToken, id, orderNumber, or bill token
  const order = await prisma.order.findFirst({
    where: {
      OR: [
        { trackingToken: cleanToken },
        { id: cleanToken },
        ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
        { bill: { token: cleanToken } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: includeConfig,
  });

  if (!order) {
    return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(order, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
