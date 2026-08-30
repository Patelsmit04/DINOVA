import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const history = await prisma.billingHistory.findMany({
    where: { shopId: session.shopId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(history);
}
