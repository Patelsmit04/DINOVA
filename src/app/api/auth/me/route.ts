import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const shop = await prisma.shop.findUnique({
    where: { id: session.shopId },
    select: { id: true, slug: true, businessName: true, email: true },
  });

  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(shop);
}
