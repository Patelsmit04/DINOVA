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
  const name = String(body.name || "").trim();
  const value = parseFloat(body.value);

  if (!name || isNaN(value) || value < 0) {
    return NextResponse.json({ error: "Name and non-negative value are required" }, { status: 400 });
  }

  const type = ["PERCENTAGE", "FLAT"].includes(body.type) ? body.type : "PERCENTAGE";
  const appliesTo = ["ENTIRE_BILL", "CATEGORY"].includes(body.appliesTo) ? body.appliesTo : "ENTIRE_BILL";

  let categoryId: string | null = null;
  if (appliesTo === "CATEGORY" && body.categoryId) {
    const cat = await prisma.category.findFirst({
      where: { id: body.categoryId, shopId: session.shopId },
    });
    if (!cat) {
      return NextResponse.json({ error: "Category not found in your shop" }, { status: 404 });
    }
    categoryId = cat.id;
  }

  const maxSort = await prisma.tax.findFirst({
    where: { shopId: session.shopId },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });

  const tax = await prisma.tax.create({
    data: {
      shopId: session.shopId,
      name,
      type,
      value,
      appliesTo,
      categoryId,
      isEnabled: body.isEnabled ?? true,
      sortOrder: (maxSort?.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json(tax, { status: 201 });
}
