import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    
    // If id is 'all', mark all as read
    if (id === "all") {
      await prisma.notification.updateMany({
        where: { shopId: session.shopId, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    const result = await prisma.notification.updateMany({
      where: {
        id,
        shopId: session.shopId,
      },
      data: {
        isRead: true,
      },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update notification error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
