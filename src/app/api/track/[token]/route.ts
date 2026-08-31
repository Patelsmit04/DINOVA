import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  if (!token) {
    return NextResponse.json({ error: "Missing tracking token" }, { status: 400 });
  }

  const orderNum = parseInt(token);

  const order = await prisma.order.findFirst({
    where: {
      OR: [
        { trackingToken: token },
        { id: token },
        ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
        { bill: { token: token } },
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

  return NextResponse.json(order);
}
