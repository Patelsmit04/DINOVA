import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { consolidateOrders } from "@/lib/billing-calc";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const bill = await prisma.bill.findUnique({
      where: { token },
      include: {
        orders: true,
        shop: {
          select: {
            slug: true,
            businessName: true,
            logoUrl: true,
            address: true,
            gstNumber: true,
            upiId: true,
            paymentQrImageUrl: true,
            taxes: true,
          },
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    const consolidated = consolidateOrders(bill.orders, bill.shop.taxes);

    const responseData = {
      ...bill,
      consolidated: {
        items: consolidated.items,
        subtotal: consolidated.subtotal,
        taxBreakdown: consolidated.taxBreakdown,
        grandTotal: consolidated.grandTotal,
      },
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("[Bill API Error]:", error);
    return NextResponse.json({ error: "Failed to load bill" }, { status: 500 });
  }
}
