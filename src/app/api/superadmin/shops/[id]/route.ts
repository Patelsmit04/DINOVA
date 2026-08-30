import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyDevAccess } from "@/lib/dev-auth";
import { hashPassword } from "@/lib/auth";
import { SUBSCRIPTION_PLANS } from "@/lib/subscription";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const isAllowed = await verifyDevAccess();
  if (!isAllowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id } = await params;

  const data: {
    isSuspended?: boolean;
    businessName?: string;
    password?: string;
  } = {};

  if (body.isSuspended !== undefined) {
    data.isSuspended = Boolean(body.isSuspended);
  }

  if (body.businessName !== undefined && String(body.businessName).trim()) {
    data.businessName = String(body.businessName).trim();
  }

  if (body.password !== undefined && String(body.password).trim()) {
    const newPass = String(body.password).trim();
    if (newPass.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters long" },
        { status: 400 }
      );
    }
    data.password = await hashPassword(newPass);
  }

  await prisma.shop.update({
    where: { id },
    data,
  });

  if (body.plan !== undefined) {
    const plan = String(body.plan).toUpperCase();
    if (["FREE", "STARTER", "PRO", "ENTERPRISE"].includes(plan)) {
      const oneYearFromNow = new Date();
      oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

      await prisma.subscription.upsert({
        where: { shopId: id },
        create: {
          shopId: id,
          plan,
          status: "ACTIVE",
          startDate: new Date(),
          endDate: oneYearFromNow,
        },
        update: {
          plan,
          status: "ACTIVE",
          startDate: new Date(),
          endDate: oneYearFromNow,
        },
      });

      // Create a manual billing history record using authoritative subscription plans
      const amount = SUBSCRIPTION_PLANS[plan]?.priceINR.yearly ?? 0;

      await prisma.billingHistory.create({
        data: {
          shopId: id,
          plan,
          amount,
          status: "PAID",
          description: "Manual yearly plan assignment by superadmin",
        },
      });
    }
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const isAllowed = await verifyDevAccess();
  if (!isAllowed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.shop.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
