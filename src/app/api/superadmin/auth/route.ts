import { NextResponse } from "next/server";
import { getDevSecret, DEV_COOKIE } from "@/lib/dev-auth";

export async function POST(request: Request) {
  try {
    const { key } = await request.json();
    const secret = getDevSecret();

    if (!key || key.trim() !== secret) {
      return NextResponse.json({ error: "Invalid secret key" }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(DEV_COOKIE, secret, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Failed to authenticate" }, { status: 500 });
  }
}
