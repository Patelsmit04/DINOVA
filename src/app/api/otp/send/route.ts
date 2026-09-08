import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendOtpEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = body.email ? String(body.email).toLowerCase().trim() : "";
    const shopName = body.shopName ? String(body.shopName).trim() : "DINOVA";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required" },
        { status: 400 }
      );
    }

    // Throttling: Enforce 60-second cooldown between requests per email
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const recentOtp = await prisma.customerOtp.findFirst({
      where: {
        email,
        createdAt: { gte: oneMinuteAgo },
      },
    });

    if (recentOtp) {
      return NextResponse.json(
        { error: "Please wait 60 seconds before requesting another verification code." },
        { status: 429 }
      );
    }

    // Generate a 6-digit random OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP record in DB
    await prisma.customerOtp.create({
      data: {
        email,
        otp,
        expiresAt,
        verified: false,
      },
    });

    // Send Email
    const emailSent = await sendOtpEmail({ to: email, otp, shopName });

    if (!emailSent) {
      return NextResponse.json(
        { error: "Could not send OTP email. Please check server email credentials." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `OTP sent to ${email}`,
    });
  } catch (error) {
    console.error("Error in OTP send route:", error);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
