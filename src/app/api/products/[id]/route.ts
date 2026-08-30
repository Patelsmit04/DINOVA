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

  const product = await prisma.product.updateMany({
    where: { id, shopId: session.shopId },
    data: {
      ...(body.name !== undefined && { name: String(body.name).trim() }),
      ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
      ...(body.description !== undefined && { description: body.description || null }),
      ...(parsedPrice !== undefined && { price: parsedPrice }),
      ...(body.unit !== undefined && { unit: body.unit || null }),
      ...(body.foodType !== undefined && { foodType: body.foodType }),
      ...(body.isAvailable !== undefined && { isAvailable: body.isAvailable }),
      ...(body.isVisible !== undefined && { isVisible: body.isVisible }),
      ...(parsedStock !== undefined && { stock: parsedStock }),
      ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl || null }),
      ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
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
