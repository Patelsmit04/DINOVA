import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canTransitionTo, isValidOrderStatus } from "@/lib/order-status";
import { emitShopOrderEvent } from "@/lib/order-events";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const nextStatus = String(body.status || "");

  if (!isValidOrderStatus(nextStatus)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const orderNum = parseInt(id);

  const existing = await prisma.order.findFirst({
    where: {
      shopId: session.shopId,
      OR: [
        { id },
        ...(isNaN(orderNum) ? [] : [{ orderNumber: orderNum }]),
        { trackingToken: id },
      ],
    },
    select: {
      id: true,
      shopId: true,
      status: true,
      orderNumber: true,
      tableNumber: true,
      grandTotal: true,
      customerPhone: true,
      trackingToken: true,
      shop: { select: { businessName: true } },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (existing.status === nextStatus) {
    return NextResponse.json({ success: true, idempotent: true });
  }

  if (!canTransitionTo(existing.status, nextStatus)) {
    return NextResponse.json(
      { error: `Cannot move order from ${existing.status} to ${nextStatus}` },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: existing.id },
      data: { status: nextStatus },
    });

    await tx.orderStatusEvent.create({
      data: {
        orderId: existing.id,
        shopId: existing.shopId,
        fromStatus: existing.status,
        status: nextStatus,
        actor: session.email ? "STAFF" : "SYSTEM",
        reason: body.reason ? String(body.reason) : null,
      },
    });
  });

  emitShopOrderEvent(existing.shopId, {
    type: "order-status-updated",
    orderId: existing.id,
    orderNumber: existing.orderNumber,
    status: nextStatus,
    tableNumber: existing.tableNumber,
    grandTotal: existing.grandTotal,
  });

  if (existing.customerPhone) {
    const origin = new URL(request.url).origin;
    const trackingUrl = `${origin}/track/${existing.trackingToken}`;
    const msg = `🔔 *Order Status Update — ${existing.shop.businessName}*\n\nYour order #${existing.orderNumber} is now *${nextStatus}*!\n\n📍 View details or track status live here:\n${trackingUrl}`;
    void sendWhatsAppMessage(existing.customerPhone, msg);
  }

  return NextResponse.json({ success: true });
}

export const PATCH = PUT;
export const POST = PUT;
