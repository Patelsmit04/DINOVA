import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

interface ImportProduct {
  name: string;
  description?: string;
  price: number;
  foodType?: string;
  imageUrl?: string;
}

interface ImportCategory {
  name: string;
  products: ImportProduct[];
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { categories }: { categories: ImportCategory[] } = await request.json();
    if (!categories || !Array.isArray(categories)) {
      return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
    }

    let categoriesCreated = 0;
    let productsCreated = 0;

    for (let cIdx = 0; cIdx < categories.length; cIdx++) {
      const catData = categories[cIdx];
      if (!catData.name) continue;

      // Find or create category
      let category = await prisma.category.findFirst({
        where: {
          shopId: session.shopId,
          name: catData.name,
        },
      });

      if (!category) {
        const maxSort = await prisma.category.findFirst({
          where: { shopId: session.shopId },
          orderBy: { sortOrder: "desc" },
          select: { sortOrder: true },
        });

        category = await prisma.category.create({
          data: {
            shopId: session.shopId,
            name: catData.name,
            sortOrder: (maxSort?.sortOrder ?? 0) + 1 + cIdx,
            isVisible: true,
          },
        });
        categoriesCreated++;
      }

      // Create products under category
      if (catData.products && Array.isArray(catData.products)) {
        for (let pIdx = 0; pIdx < catData.products.length; pIdx++) {
          const prodData = catData.products[pIdx];
          if (!prodData.name || typeof prodData.price !== "number") continue;

          await prisma.product.create({
            data: {
              shopId: session.shopId,
              categoryId: category.id,
              name: prodData.name,
              description: prodData.description || null,
              price: prodData.price,
              foodType: prodData.foodType || "NA",
              imageUrl: prodData.imageUrl || null,
              isAvailable: true,
              isVisible: true,
              sortOrder: pIdx + 1,
            },
          });
          productsCreated++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      categoriesCreated,
      productsCreated,
    });
  } catch (error) {
    console.error("Failed to import AI menu:", error);
    return NextResponse.json({ error: "Failed to import menu" }, { status: 500 });
  }
}
