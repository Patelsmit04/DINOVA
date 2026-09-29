import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  let parsedPrice: number | undefined;
  if (body.price !== undefined) {
    parsedPrice = parseFloat(body.price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json({ error: "Price must be a non-negative number" }, { status: 400 });
    }
  }

  let parsedStock: number | null | undefined;
  if (body.stock !== undefined) {
    if (body.stock === null || body.stock === "") {
      parsedStock = null;
    } else {
      parsedStock = parseInt(body.stock);
      if (isNaN(parsedStock) || parsedStock < 0) {
        return NextResponse.json({ error: "Stock must be a non-negative number" }, { status: 400 });
      }
    }
  }

  let verifiedCategoryId: string | undefined;
  if (body.categoryId !== undefined) {
    const category = await prisma.category.findFirst({
      where: { id: body.categoryId, shopId: session.shopId },
    });
    if (!category) {
      return NextResponse.json({ error: "Category not found in your shop" }, { status: 404 });
    }
    verifiedCategoryId = category.id;
  }

  const product = await prisma.product.updateMany({
    where: { id, shopId: session.shopId },
    data: {
      ...(body.name !== undefined && { name: String(body.name).trim() }),
      ...(verifiedCategoryId !== undefined && { categoryId: verifiedCategoryId }),
      ...(body.description !== undefined && { description: body.description || null }),
      ...(parsedPrice !== undefined && { price: parsedPrice }),
      ...(body.unit !== undefined && { unit: body.unit || null }),
      ...(body.foodType !== undefined && { foodType: ["VEG", "NON_VEG", "VEGAN", "EGG", "NA"].includes(body.foodType) ? body.foodType : "NA" }),
      ...(body.isAvailable !== undefined && { isAvailable: Boolean(body.isAvailable) }),
      ...(body.isVisible !== undefined && { isVisible: Boolean(body.isVisible) }),
      ...(parsedStock !== undefined && { stock: parsedStock }),
      ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl || null }),
      ...(body.sortOrder !== undefined && { sortOrder: Number(body.sortOrder) || 0 }),
    },
  });

  if (product.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  await prisma.product.deleteMany({
    where: { id, shopId: session.shopId },
  });

  return NextResponse.json({ success: true });
}
