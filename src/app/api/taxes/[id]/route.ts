import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  const data: {
    name?: string;
    type?: string;
    value?: number;
    appliesTo?: string;
    categoryId?: string | null;
    isEnabled?: boolean;
    sortOrder?: number;
  } = {};

  if (body.name !== undefined) {
    const trimmed = String(body.name).trim();
    if (!trimmed) return NextResponse.json({ error: "Tax name cannot be empty" }, { status: 400 });
    data.name = trimmed;
  }
  if (body.type !== undefined) {
    if (!["PERCENTAGE", "FLAT"].includes(body.type)) {
      return NextResponse.json({ error: "Invalid tax type" }, { status: 400 });
    }
    data.type = body.type;
  }
  if (body.value !== undefined) {
    const val = parseFloat(body.value);
    if (isNaN(val) || val < 0) {
      return NextResponse.json({ error: "Tax value must be a non-negative number" }, { status: 400 });
    }
    data.value = val;
  }
  if (body.appliesTo !== undefined) {
    if (!["ENTIRE_BILL", "CATEGORY"].includes(body.appliesTo)) {
      return NextResponse.json({ error: "Invalid appliesTo value" }, { status: 400 });
    }
    data.appliesTo = body.appliesTo;
  }
  if (body.categoryId !== undefined) {
    if (body.categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: body.categoryId, shopId: session.shopId },
      });
      if (!cat) return NextResponse.json({ error: "Category not found" }, { status: 404 });
      data.categoryId = body.categoryId;
    } else {
      data.categoryId = null;
    }
  }
  if (body.isEnabled !== undefined) {
    data.isEnabled = Boolean(body.isEnabled);
  }
  if (body.sortOrder !== undefined) {
    const s = Number(body.sortOrder);
    if (!isNaN(s)) data.sortOrder = s;
  }

  const tax = await prisma.tax.updateMany({
    where: { id, shopId: session.shopId },
    data,
  });

  if (tax.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  await prisma.tax.deleteMany({
    where: { id, shopId: session.shopId },
  });

  return NextResponse.json({ success: true });
}
