import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyDevAccess } from "@/lib/dev-auth";
import { createToken, setSessionCookie } from "@/lib/auth";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const isAllowed = await verifyDevAccess();
  if (!isAllowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const shop = await prisma.shop.findUnique({
    where: { id },
    select: { id: true, email: true },
  });

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  // Create JWT token and set the session cookie for the restaurant admin
  const token = await createToken({ shopId: shop.id, email: shop.email });
  await setSessionCookie(token);

  return NextResponse.json({ success: true });
}
