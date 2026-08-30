import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { coercePlan, getGraceEndDate, getPlanLimit, SUBSCRIPTION_PLANS } from "@/lib/subscription";
import { getShopSubscriptionInfo } from "@/lib/subscription-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [subscription, info] = await Promise.all([
    prisma.subscription.findUnique({
      where: { shopId: session.shopId },
    }),
    getShopSubscriptionInfo(session.shopId),
  ]);

  return NextResponse.json({
    subscription,
    limits: getPlanLimit(subscription?.plan),
    info,
  });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const plan = coercePlan(body.plan);
  const status = body.status ? String(body.status) : "ACTIVE";
  const autoRenew = Boolean(body.autoRenew);
  const billingCycle = body.billingCycle === "YEARLY" ? "YEARLY" : "MONTHLY";
  const durationDays = body.billingCycle === "YEARLY" ? 365 : 30;

  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + durationDays);

  const subscription = await prisma.subscription.upsert({
    where: { shopId: session.shopId },
    create: {
      shopId: session.shopId,
      plan,
      status,
      autoRenew,
      startDate,
      endDate,
      graceEndsAt: getGraceEndDate(endDate),
      paymentId: body.paymentId ? String(body.paymentId) : null,
    },
    update: {
      plan,
      status,
      autoRenew,
      startDate,
      endDate,
      graceEndsAt: getGraceEndDate(endDate),
      paymentId: body.paymentId ? String(body.paymentId) : null,
    },
  });

  const isUSD = body.currency === "USD";
  const planConfig = SUBSCRIPTION_PLANS[plan];
  const priceObj = isUSD ? planConfig?.priceUSD : planConfig?.priceINR;
  const amount = billingCycle === "YEARLY" ? (priceObj?.yearly ?? 1499) : (priceObj?.monthly ?? 149);

  await prisma.billingHistory.create({
    data: {
      shopId: session.shopId,
      plan,
      amount,
      status: status === "ACTIVE" ? "PAID" : "PENDING",
      paymentId: body.paymentId ? String(body.paymentId) : null,
      description: `Plan changed to ${plan} (${billingCycle.toLowerCase()})`,
    },
  });

  const info = await getShopSubscriptionInfo(session.shopId);

  return NextResponse.json({
    subscription,
    limits: getPlanLimit(subscription.plan),
    info,
  });
}
