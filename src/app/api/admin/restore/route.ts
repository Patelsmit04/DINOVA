import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { backupData, options } = body;

    if (!backupData || !backupData.data) {
      return NextResponse.json({ error: "Invalid backup file format" }, { status: 400 });
    }

    const data = backupData.data;
    const { restoreMenu = true, restoreTaxes = true, restoreSettings = true } = options || {};

    await prisma.$transaction(async (tx) => {
      // 1. Restore Menu & Categories
      if (restoreMenu && Array.isArray(data.categories)) {
        for (const cat of data.categories) {
          let category = await tx.category.findFirst({
            where: { shopId: session.shopId, name: cat.name },
          });

          if (!category) {
            category = await tx.category.create({
              data: {
                shopId: session.shopId,
                name: cat.name,
                isVisible: cat.isVisible ?? true,
                sortOrder: cat.sortOrder ?? 0,
              },
            });
          }

          if (Array.isArray(cat.products)) {
            for (const prod of cat.products) {
              const existingProd = await tx.product.findFirst({
                where: { shopId: session.shopId, name: prod.name },
              });

              if (existingProd) {
                await tx.product.update({
                  where: { id: existingProd.id },
                  data: {
                    categoryId: category.id,
                    price: parseFloat(prod.price),
                    description: prod.description || null,
                    unit: prod.unit || null,
                    foodType: prod.foodType || "NA",
                    isAvailable: prod.isAvailable ?? true,
                    isVisible: prod.isVisible ?? true,
                    stock: prod.stock !== null ? parseInt(prod.stock) : null,
                    imageUrl: prod.imageUrl || null,
                  },
                });
              } else {
                await tx.product.create({
                  data: {
                    shopId: session.shopId,
                    categoryId: category.id,
                    name: prod.name,
                    price: parseFloat(prod.price),
                    description: prod.description || null,
                    unit: prod.unit || null,
                    foodType: prod.foodType || "NA",
                    isAvailable: prod.isAvailable ?? true,
                    isVisible: prod.isVisible ?? true,
                    stock: prod.stock !== null ? parseInt(prod.stock) : null,
                    imageUrl: prod.imageUrl || null,
                  },
                });
              }
            }
          }
        }
      }

      // 2. Restore Tax Rules
      if (restoreTaxes && Array.isArray(data.taxes)) {
        for (const tax of data.taxes) {
          const existingTax = await tx.tax.findFirst({
            where: { shopId: session.shopId, name: tax.name },
          });

          if (existingTax) {
            await tx.tax.update({
              where: { id: existingTax.id },
              data: {
                type: tax.type,
                value: parseFloat(tax.value),
                isEnabled: tax.isEnabled ?? true,
                appliesTo: tax.appliesTo || "ENTIRE_BILL",
              },
            });
          } else {
            await tx.tax.create({
              data: {
                shopId: session.shopId,
                name: tax.name,
                type: tax.type,
                value: parseFloat(tax.value),
                isEnabled: tax.isEnabled ?? true,
                appliesTo: tax.appliesTo || "ENTIRE_BILL",
              },
            });
          }
        }
      }

      // 3. Restore Settings
      if (restoreSettings) {
        const updateFields: Record<string, any> = {};
        if (data.businessName) updateFields.businessName = data.businessName;
        if (data.businessType) updateFields.businessType = data.businessType;
        if (data.whatsappNumber) updateFields.whatsappNumber = data.whatsappNumber;
        if (data.currency) updateFields.currency = data.currency;
        if (data.upiId !== undefined) updateFields.upiId = data.upiId;
        if (data.gstNumber !== undefined) updateFields.gstNumber = data.gstNumber;
        if (data.address !== undefined) updateFields.address = data.address;
        if (data.orderDeliveryMethod) updateFields.orderDeliveryMethod = data.orderDeliveryMethod;
        if (data.numberOfTables) updateFields.numberOfTables = data.numberOfTables;

        if (Object.keys(updateFields).length > 0) {
          await tx.shop.update({
            where: { id: session.shopId },
            data: updateFields,
          });
        }
      }
    });

    return NextResponse.json({ success: true, message: "Selective restore completed successfully" });
  } catch (error) {
    console.error("Restore backup error:", error);
    return NextResponse.json({ error: "Failed to restore backup" }, { status: 500 });
  }
}
