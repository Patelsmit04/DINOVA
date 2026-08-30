import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const table = searchParams.get("table");

  if (!table) {
    return NextResponse.json({ bill: null });
  }

  const shop = await prisma.shop.findUnique({
    where: { slug },
    select: { id: true, taxes: true },
  });

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const activeBill = await prisma.bill.findFirst({
    where: {
      shopId: shop.id,
      tableNumber: table,
      paymentStatus: "UNPAID",
    },
    include: {
      orders: {
        orderBy: { createdAt: "asc" }
      }
    }
  });

  if (!activeBill) {
    return NextResponse.json({ bill: null });
  }

  let consolidatedSubtotal = 0;
  
  activeBill.orders.forEach(order => {
    try {
      const items = JSON.parse(order.items || "[]");
      items.forEach((item: any) => {
        consolidatedSubtotal += item.price * item.quantity;
      });
    } catch {
      // ignore
    }
  });

  const totalTax = shop.taxes
    .filter(t => t.isEnabled)
    .reduce((sum, tax) => {
      if (tax.type === "PERCENTAGE") {
        return sum + (consolidatedSubtotal * tax.value) / 100;
      }
      return sum + tax.value;
    }, 0);

  const consolidatedGrandTotal = consolidatedSubtotal + totalTax;

  return NextResponse.json({
    bill: {
      token: activeBill.token,
      grandTotal: consolidatedGrandTotal,
      orderCount: activeBill.orders.length
    }
  });
}
