import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const order = await prisma.order.findUnique({
    where: { trackingToken: token },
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
