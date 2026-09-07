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

  const cleanToken = token.trim();
  const orderNum = parseInt(cleanToken);

  const order = await prisma.order.findFirst({
    where: {
      OR: [
        { trackingToken: cleanToken },
        { id: cleanToken },
        ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
        { bill: { token: cleanToken } },
        { bill: { id: cleanToken } },
        { bill: { billNumber: cleanToken } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      shop: {
        select: {
          businessName: true,
          logoUrl: true,
        },
      },
      statusEvents: {
        orderBy: { createdAt: "asc" },
      },
      bill: {
        select: {
          token: true,
          paymentStatus: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(order, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
    },
  });
}
