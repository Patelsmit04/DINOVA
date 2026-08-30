import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const shop = await prisma.shop.findUnique({ where: { email } });
    
    if (!shop) {
      // Return 200 even if not found to prevent email enumeration
      return NextResponse.json({ success: true });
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
      subject: "Password Reset OTP - Dinova",
      text: `Your OTP for password reset is: ${otp}. It will expire in 15 minutes.`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>You requested a password reset for your Dinova shop (<strong>${shop.businessName}</strong>).</p>
          <p>Your OTP is:</p>
          <h1 style="background: #f4f4f4; padding: 10px; text-align: center; letter-spacing: 5px;">${otp}</h1>
          <p>This code will expire in 15 minutes. If you did not request this, please ignore this email.</p>
        </div>
      `
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
