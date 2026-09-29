import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const products = await prisma.product.findMany({
    where: { shopId: session.shopId },
    include: { category: { select: { name: true } } },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsedPrice = parseFloat(body.price);
  if (!body.name || !body.categoryId || isNaN(parsedPrice) || parsedPrice < 0) {
    return NextResponse.json({ error: "Valid name, category, and non-negative price are required" }, { status: 400 });
  }

  const parsedStock = body.stock !== undefined && body.stock !== null && body.stock !== "" ? parseInt(body.stock) : null;
  if (parsedStock !== null && (isNaN(parsedStock) || parsedStock < 0)) {
    return NextResponse.json({ error: "Stock must be a non-negative number" }, { status: 400 });
  }

  const category = await prisma.category.findFirst({
    where: { id: body.categoryId, shopId: session.shopId },
  });
  if (!category) {
    return NextResponse.json({ error: "Category not found in your shop" }, { status: 404 });
  }

  const product = await prisma.product.create({
    data: {
      shopId: session.shopId,
      categoryId: category.id,
      name: String(body.name).trim(),
      description: body.description ? String(body.description) : null,
      price: parsedPrice,
      unit: body.unit ? String(body.unit) : null,
      foodType: ["VEG", "NON_VEG", "VEGAN", "EGG", "NA"].includes(body.foodType) ? body.foodType : "NA",
      isAvailable: body.isAvailable ?? true,
      isVisible: body.isVisible ?? true,
      stock: parsedStock,
      imageUrl: body.imageUrl || null,
    },
  });

  return NextResponse.json(product, { status: 201 });
}
