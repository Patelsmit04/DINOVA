import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();
    const { type, tableNumber } = body;

    if (!type) {
      return NextResponse.json({ error: "Notification type required" }, { status: 400 });
    }

    const shop = await prisma.shop.findUnique({
      where: { slug },
    });

    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Rate-limiting check: limit notifications per table/type within 15 seconds
    const fifteenSecondsAgo = new Date(Date.now() - 15000);
    const recentNotif = await prisma.notification.findFirst({
      where: {
        shopId: shop.id,
        type,
        tableNumber: tableNumber || null,
        createdAt: { gte: fifteenSecondsAgo },
      },
    });

    if (recentNotif) {
      return NextResponse.json(
        { error: "Please wait a moment before sending another request." },
        { status: 429 }
      );
    }

    let message = "";
    const tableStr = tableNumber ? ` (Table ${tableNumber})` : "";
    
    if (type === "CALL_STAFF") {
      message = `Customer${tableStr} needs assistance.`;
    } else if (type === "REQUEST_BILL") {
      message = `Customer${tableStr} requested the bill.`;
    } else {
      message = `New notification from customer${tableStr}.`;
    }

    const notification = await prisma.notification.create({
      data: {
        shopId: shop.id,
        type,
        message,
        tableNumber: tableNumber || null,
      },
    });

    return NextResponse.json(notification);
  } catch (error) {
    console.error("Notify error:", error);
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 });
  }
}
