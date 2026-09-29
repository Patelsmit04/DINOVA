import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  const data: { name?: string; sortOrder?: number; isVisible?: boolean } = {};
  if (body.name !== undefined) {
    const trimmed = String(body.name).trim();
    if (!trimmed) return NextResponse.json({ error: "Category name cannot be empty" }, { status: 400 });
    data.name = trimmed;
  }
  if (body.sortOrder !== undefined) {
    const num = Number(body.sortOrder);
    if (isNaN(num)) return NextResponse.json({ error: "Invalid sortOrder" }, { status: 400 });
    data.sortOrder = num;
  }
  if (body.isVisible !== undefined) {
    data.isVisible = Boolean(body.isVisible);
  }

  const category = await prisma.category.updateMany({
    where: { id, shopId: session.shopId },
    data,
  });

  if (category.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  await prisma.category.deleteMany({
    where: { id, shopId: session.shopId },
  });

  return NextResponse.json({ success: true });
}
