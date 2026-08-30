import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, createToken } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const ALLOWED_BUSINESS_TYPES = [
  "RESTAURANT",
  "CAFE_TEA_STALL",
  "BAKERY",
  "CLOUD_KITCHEN",
  "FOOD_TRUCK",
  "DHABA",
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { businessName, businessType, whatsappNumber, email, password, acceptedTerms } = body;

    if (!businessName || !whatsappNumber || !email || !password || !acceptedTerms) {
      return NextResponse.json(
        { error: "All fields are required, including Terms acceptance" },
        { status: 400 }
      );
    }

    const existing = await prisma.shop.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    let slug = slugify(businessName);
    const slugExists = await prisma.shop.findUnique({ where: { slug } });
    if (slugExists) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const hashedPassword = await hashPassword(password);

    const selectedType =
      typeof businessType === "string" && ALLOWED_BUSINESS_TYPES.includes(businessType)
        ? businessType
        : "RESTAURANT";

    const shop = await prisma.shop.create({
      data: {
        slug,
        email,
        password: hashedPassword,
        businessName,
        businessType: selectedType,
        whatsappNumber,
        acceptedTerms: Boolean(acceptedTerms),
        numberOfTables: 5,
        subscription: {
          create: {
            plan: "FREE",
            status: "ACTIVE",
            startDate: new Date(),
          },
        },
      },
    });

    const isHttps = request.url.startsWith("https://");
    const token = await createToken({ shopId: shop.id, email: shop.email });
    const response = NextResponse.json({ success: true, slug: shop.slug });
    response.cookies.set("dinova-session", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
