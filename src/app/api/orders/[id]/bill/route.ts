import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { emitShopOrderEvent } from "@/lib/order-events";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const order = await prisma.order.findFirst({
    where: { id, shopId: session.shopId },
    include: {
      shop: {
        select: {
          businessName: true,
          address: true,
          gstNumber: true,
          logoUrl: true,
          upiId: true,
          paymentQrImageUrl: true,
        },
      },
      bill: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  let billRecord = order.bill;
  if (!billRecord) {
    const existingCount = await prisma.bill.count({ where: { shopId: session.shopId } });
    const billNumber = `DIN-${String(existingCount + 1).padStart(5, "0")}`;
    billRecord = await prisma.bill.create({
      data: {
        shopId: session.shopId,
        billNumber,
        tableNumber: order.tableNumber,
        paymentStatus: "UNPAID",
      },
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { billId: billRecord.id },
    });
  }

  const billId = billRecord.id;
  const nextPaymentStatus = body.paymentStatus ? String(body.paymentStatus) : billRecord.paymentStatus;
  const nextPaymentMethod = body.paymentMethod ? String(body.paymentMethod) : billRecord.paymentMethod;
  const nextPaidAmount =
    body.paidAmount !== undefined && body.paidAmount !== null
      ? Number(body.paidAmount)
      : billRecord.paidAmount;
  const nextNote = body.note ? String(body.note) : billRecord.note;
  const nextDiscountType = body.discountType !== undefined ? (body.discountType ? String(body.discountType) : null) : billRecord.discountType;
  const nextDiscountValue = body.discountValue !== undefined ? Number(body.discountValue) : billRecord.discountValue;
  const nextDiscountNote = body.discountNote !== undefined ? (body.discountNote ? String(body.discountNote) : null) : billRecord.discountNote;

  const bill = await prisma.$transaction(async (tx) => {
    const updatedBill = await tx.bill.update({
      where: { id: billId },
      data: {
        paymentStatus: nextPaymentStatus,
        paymentMethod: nextPaymentMethod,
        paidAmount: nextPaidAmount,
        discountType: nextDiscountType,
        discountValue: nextDiscountValue,
        discountNote: nextDiscountNote,
        note: nextNote,
      },
    });

    if (nextPaymentStatus === "PAID") {
      // Find orders that are moving to COMPLETED
      const openOrders = await tx.order.findMany({
        where: {
          billId: billId,
          status: { notIn: ["CANCELLED", "COMPLETED"] },
        },
        select: { id: true, orderNumber: true, tableNumber: true, grandTotal: true, status: true },
      });

      if (openOrders.length > 0) {
        await tx.order.updateMany({
          where: {
            id: { in: openOrders.map((o) => o.id) },
          },
          data: { status: "COMPLETED" },
        });

        for (const opOrder of openOrders) {
          await tx.orderStatusEvent.create({
            data: {
              orderId: opOrder.id,
              shopId: session.shopId,
              fromStatus: opOrder.status,
              status: "COMPLETED",
              actor: session.email ? "STAFF" : "SYSTEM",
              reason: "Bill settled as PAID",
            },
          });
        }
      }
    }

    return updatedBill;
  });

  emitShopOrderEvent(session.shopId, {
    type: "order-status-updated",
  });

  const origin = new URL(request.url).origin;
  const billLink = `${origin}/bill/${bill.token}`;

  if (order.customerPhone) {
    const pdfUrl = `${origin}/api/bill/${bill.token}/pdf`;
    const msg = `\u{1F9FE} *Bill Generated \u2014 ${order.shop.businessName}*\n\nYour invoice #${bill.billNumber} for Order #${order.orderNumber} is ready.\nAmount Due: ₹${order.grandTotal.toFixed(2)}\nPayment Status: *${bill.paymentStatus}*\n\n\u{1F4CD} View receipt & pay online:\n${billLink}\n\n\u{1F4C4} Download PDF invoice directly:\n${pdfUrl}`;
    void sendWhatsAppMessage(order.customerPhone, msg);
  }

  return NextResponse.json({
    bill,
    billLink,
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      subtotal: order.subtotal,
      grandTotal: order.grandTotal,
      taxBreakdown: order.taxBreakdown,
      items: order.items,
      createdAt: order.createdAt,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      shop: order.shop,
    },
  });
}
