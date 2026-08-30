import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { currentPassword } = await request.json();

    if (!currentPassword) {
      return NextResponse.json({ error: "Current password is required" }, { status: 400 });
    }

    const shop = await prisma.shop.findUnique({ where: { id: session.shopId } });
    
    if (!shop) {
      return NextResponse.json({ error: "Shop not found" }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(currentPassword, shop.password);
    if (!isMatch) {
      return NextResponse.json({ error: "Incorrect current password" }, { status: 400 });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    await prisma.shop.update({
      where: { id: shop.id },
      data: {
        resetOtp: otp,
        resetOtpExpiry: expiry,
      },
    });

    await sendEmail({
      to: shop.email,
      subject: "Password Change OTP - Dinova",
      text: `Your OTP to authorize a password change is: ${otp}. It will expire in 15 minutes.`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Password Change Authorization</h2>
          <p>You requested to change the password for your Dinova shop (<strong>${shop.businessName}</strong>).</p>
          <p>Your authorization OTP is:</p>
          <h1 style="background: #f4f4f4; padding: 10px; text-align: center; letter-spacing: 5px;">${otp}</h1>
          <p>This code will expire in 15 minutes. If you did not request this, please secure your account immediately.</p>
        </div>
      `
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Request password change error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
