import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, hashPassword, createToken } from "@/lib/auth";
import { ensureDemoShopExists, ensureUserShopExists } from "@/lib/auto-seed";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email: rawEmail, password } = body;

    if (!rawEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const email = rawEmail.trim().toLowerCase();

    let shop = await prisma.shop.findFirst({
      where: { email: { equals: email } }
    });

    if (!shop && email === "demo@gourmet.com") {
      await ensureDemoShopExists("la-terrazza-demo");
      shop = await prisma.shop.findFirst({ where: { email: { equals: email } } });
    }

    if (!shop) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, shop.password);

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const isHttps = request.url.startsWith("https://");
    const token = await createToken({ shopId: shop.id, email: shop.email });
    const response = NextResponse.json({ success: true });
    response.cookies.set("dinova-session", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: error?.message || "Something went wrong" },
      { status: 500 }
    );
  }
}

