import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxes = await prisma.tax.findMany({
    where: { shopId: session.shopId },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json(taxes);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();

  if (!body.name || body.value === undefined) {
    return NextResponse.json({ error: "Name and value are required" }, { status: 400 });
  }

  const maxSort = await prisma.tax.findFirst({
    where: { shopId: session.shopId },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });

  const tax = await prisma.tax.create({
    data: {
      shopId: session.shopId,
      name: body.name,
      type: body.type || "PERCENTAGE",
      value: parseFloat(body.value),
      appliesTo: body.appliesTo || "ENTIRE_BILL",
      categoryId: body.categoryId || null,
      isEnabled: body.isEnabled ?? true,
      sortOrder: (maxSort?.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json(tax, { status: 201 });
}
