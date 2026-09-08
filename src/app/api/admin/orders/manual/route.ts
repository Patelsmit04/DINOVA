import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { emitShopOrderEvent } from "@/lib/order-events";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { 
      items, 
      customerName, 
      customerPhone, 
      tableNumber, 
      notes, 
      paymentMethod, 
      discountValue, 
      discountType 
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    // 1. Fetch Taxes for this shop
    const taxes = await prisma.tax.findMany({
      where: { shopId: session.shopId, isEnabled: true },
    });

    // 2. Calculate Subtotal
    const subtotal = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);

    // 3. Calculate Discount
    let calculatedDiscount = 0;
    if (discountValue && discountValue > 0) {
      if (discountType === "%") {
        calculatedDiscount = subtotal * (discountValue / 100);
      } else {
        calculatedDiscount = discountValue;
      }
    }
    
    // Ensure discount doesn't exceed subtotal
    calculatedDiscount = Math.min(calculatedDiscount, subtotal);
    const discountedSubtotal = subtotal - calculatedDiscount;

    // 4. Calculate Taxes
    let totalTaxAmount = 0;
    const taxBreakdownArray: any[] = [];
    
    if (discountedSubtotal > 0) {
      taxes.forEach((tax) => {
        // Simplified tax calculation (applies to ENTIRE_BILL for now)
        if (tax.appliesTo === "ENTIRE_BILL") {
          let taxAmt = 0;
          if (tax.type === "PERCENTAGE") {
            taxAmt = discountedSubtotal * (tax.value / 100);
          } else {
            taxAmt = tax.value;
          }
          totalTaxAmount += taxAmt;
          taxBreakdownArray.push({
            id: tax.id,
            name: tax.name,
            amount: taxAmt,
          });
        }
      });
    }

    const grandTotal = discountedSubtotal + totalTaxAmount;
    
    // Include discount info in tax breakdown for UI rendering purposes
    const finalTaxBreakdown = {
      taxes: taxBreakdownArray,
      discount: {
        value: discountValue || 0,
        type: discountType || "NONE",
        amountApplied: calculatedDiscount
      }
    };

    const isPaid = paymentMethod !== "PENDING";
    const paymentStatus = isPaid ? "PAID" : "UNPAID";

    // 5. Create Order and Bill inside transaction
    const result = await prisma.$transaction(async (tx) => {
      // Find active bill if tableNumber exists and is not paid immediately
      let activeBill = null;
      if (tableNumber && !isPaid) {
        activeBill = await tx.bill.findFirst({
          where: {
            shopId: session.shopId,
            tableNumber: tableNumber,
            paymentStatus: "UNPAID",
          },
        });
      }

      // If no active bill, or if we are paying immediately (which implies a closed session), create a new bill
      if (!activeBill) {
        const existingCount = await tx.bill.count({ where: { shopId: session.shopId } });
        const billNumber = `DIN-${String(existingCount + 1).padStart(5, "0")}`;
        
        activeBill = await tx.bill.create({
          data: {
            shopId: session.shopId,
            billNumber,
            tableNumber: tableNumber || null,
            paymentStatus: paymentStatus,
            paymentMethod: isPaid ? paymentMethod : null,
            paidAmount: isPaid ? grandTotal : null,
          }
        });
      } else if (isPaid) {
        // If we found an active bill but the admin is paying for THIS order, we should probably 
        // close out the whole table? 
        // For manual orders, usually you want it attached to the table. If they pay, the whole bill is paid.
        // Let's update the active bill to PAID.
        activeBill = await tx.bill.update({
          where: { id: activeBill.id },
          data: {
            paymentStatus: "PAID",
            paymentMethod: paymentMethod,
            // paidAmount should technically sum up all orders, but we'll leave it simple for now
          }
        });
      }

      const lastOrder = await tx.order.findFirst({
        where: { shopId: session.shopId },
        orderBy: { orderNumber: "desc" },
        select: { orderNumber: true },
      });

      const orderStatus = isPaid ? "COMPLETED" : "ACCEPTED";

      const createdOrder = await tx.order.create({
        data: {
          shopId: session.shopId,
          orderNumber: (lastOrder?.orderNumber ?? 0) + 1,
          customerName: customerName || "Walk-in",
          customerPhone: customerPhone || null,
          tableNumber: tableNumber || null,
          notes: notes || null,
          items: JSON.stringify(items),
          subtotal,
          taxBreakdown: JSON.stringify(finalTaxBreakdown),
          grandTotal,
          status: orderStatus,
          billId: activeBill.id,
          statusEvents: {
            create: [
              { shopId: session.shopId, status: "PENDING" },
              { shopId: session.shopId, status: "ACCEPTED" },
              ...(isPaid ? [{ shopId: session.shopId, status: "COMPLETED" }] : [])
            ]
          }
        },
        include: {
          statusEvents: true,
          bill: true
        }
      });

      return createdOrder;
    });

    emitShopOrderEvent(session.shopId, {
      type: "order-created",
      orderId: result.id,
      orderNumber: result.orderNumber,
      status: result.status,
      tableNumber: result.tableNumber,
      createdAt: result.createdAt,
      grandTotal: result.grandTotal,
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error("Manual order creation error:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
