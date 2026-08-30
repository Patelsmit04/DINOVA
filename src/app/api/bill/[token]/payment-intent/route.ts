import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { emitShopOrderEvent } from "@/lib/order-events";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await request.json();
    const { paymentMethod, action } = body;

    if (!paymentMethod && !action) {
      return NextResponse.json({ error: "Missing paymentMethod or action" }, { status: 400 });
    }

    const bill = await prisma.bill.findUnique({
      where: { token },
      include: {
        orders: { select: { orderNumber: true, tableNumber: true, id: true, grandTotal: true, createdAt: true, status: true } },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    let nextStatus = bill.paymentStatus;
    let nextMethod: string | null = paymentMethod ? String(paymentMethod) : bill.paymentMethod;

    if (action === "CANCEL_PAYMENT") {
      nextStatus = "UNPAID";
      nextMethod = null;
    } else if (action === "CLAIM_PAID") {
      nextStatus = "PENDING_VERIFICATION";
      nextMethod = String(paymentMethod || "ONLINE");
    } else if (paymentMethod === "CASH" || paymentMethod === "CARD") {
      nextStatus = "PENDING_VERIFICATION";
    }

    // Idempotency check: if status and method are already applied, don't spam notifications
    if (bill.paymentStatus === nextStatus && bill.paymentMethod === nextMethod) {
      return NextResponse.json({ success: true, bill, idempotent: true });
    }

    const updatedBill = await prisma.bill.update({
      where: { id: bill.id },
      data: {
        paymentMethod: nextMethod,
        paymentStatus: nextStatus,
      },
    });

    emitShopOrderEvent(bill.shopId, {
      type: "order-status-updated",
    });

    if (action === "CLAIM_PAID" || paymentMethod === "CASH" || paymentMethod === "CARD" || paymentMethod === "ONLINE") {
      emitShopOrderEvent(bill.shopId, {
        type: "payment-intent-updated",
        method: nextMethod,
        status: nextStatus,
        tableNumber: bill.tableNumber,
        billNumber: bill.billNumber,
      });

      const tableStr = bill.tableNumber ? ` (Table ${bill.tableNumber})` : "";
      let notifMessage = `Customer${tableStr} selected ${nextMethod || "payment"}.`;
      if (action === "CLAIM_PAID") {
        notifMessage = `Table${tableStr} claimed UPI payment. Please verify and approve.`;
      }

      await prisma.notification.create({
        data: {
          shopId: bill.shopId,
          type: action === "CLAIM_PAID" ? "PAYMENT_CLAIMED" : "PAYMENT_INTENT",
          message: notifMessage,
          tableNumber: bill.tableNumber || null,
        },
      });
    }

    return NextResponse.json({ success: true, bill: updatedBill });
  } catch (error) {
    console.error("Payment intent error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
