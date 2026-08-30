import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureDemoShopExists } from "@/lib/auto-seed";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let shop = await prisma.shop.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      businessName: true,
      businessType: true,
      logoUrl: true,
      phone: true,
      whatsappNumber: true,
      currency: true,
      address: true,
      upiId: true,
      paymentQrImageUrl: true,
      acceptCash: true,
      requireCustomerName: true,
      requirePhone: true,
      requireTableNumber: true,
      requireDeliveryAddress: true,
      allowNotes: true,
      menuIsLive: true,
      orderDeliveryMethod: true,
      numberOfTables: true,
      subscription: {
        select: { plan: true },
      },
      categories: {
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          products: {
            where: { isVisible: true },
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              imageUrl: true,
              unit: true,
              foodType: true,
              isAvailable: true,
              stock: true,
            },
          },
        },
      },
      taxes: {
        where: { isEnabled: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          type: true,
          value: true,
          appliesTo: true,
          categoryId: true,
        },
      },
    },
  });

  if (!shop) {
    await ensureDemoShopExists(slug);
    shop = await prisma.shop.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        businessName: true,
        businessType: true,
        logoUrl: true,
        phone: true,
        whatsappNumber: true,
        currency: true,
        address: true,
        upiId: true,
        paymentQrImageUrl: true,
        acceptCash: true,
        requireCustomerName: true,
        requirePhone: true,
        requireTableNumber: true,
        requireDeliveryAddress: true,
        allowNotes: true,
        menuIsLive: true,
        orderDeliveryMethod: true,
        numberOfTables: true,
        subscription: {
          select: { plan: true },
        },
        categories: {
          where: { isVisible: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            products: {
              where: { isVisible: true },
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                name: true,
                description: true,
                price: true,
                imageUrl: true,
                unit: true,
                foodType: true,
                isAvailable: true,
                stock: true,
              },
            },
          },
        },
        taxes: {
          where: { isEnabled: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            type: true,
            value: true,
            appliesTo: true,
            categoryId: true,
          },
        },
      },
    });
  }

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  if (!shop.menuIsLive) {
    return NextResponse.json({ error: "Menu is currently offline" }, { status: 503 });
  }

  return NextResponse.json(shop);
}
