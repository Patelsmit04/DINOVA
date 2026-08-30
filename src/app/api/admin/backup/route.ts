import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const shop = await prisma.shop.findUnique({
      where: { id: session.shopId },
      include: {
        categories: {
          include: {
            products: true,
          },
        },
        taxes: true,
        orders: {
          orderBy: { createdAt: "desc" },
          take: 500,
          include: {
            bill: true,
          },
        },
        subscription: true,
      },
    });

    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    // Strip password hash from backup JSON
    const { password, ...backupData } = shop;

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      system: "DINOVA Restaurant Automation System",
      version: "1.0",
      data: backupData,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="dinova-backup-${shop.slug}-${Date.now()}.json"`,
      },
    });
  } catch (error) {
    console.error("Backup export error:", error);
    return NextResponse.json({ error: "Failed to generate backup" }, { status: 500 });
  }
}
