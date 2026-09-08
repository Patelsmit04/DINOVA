import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("dinova-session");

  if (pathname.startsWith("/superadmin")) {
    const secret = process.env.DEV_SECRET_KEY?.trim() || (process.env.NODE_ENV === "production" ? "" : "supersecret");
    if (!secret) {
      return new NextResponse("Superadmin passkey not configured in production environment.", { status: 503 });
    }
    const keyParam = request.nextUrl.searchParams.get("key");
    const devSession = request.cookies.get("dinova-dev-session")?.value;

    if (keyParam === secret) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete("key");
      const response = NextResponse.redirect(cleanUrl);
      response.cookies.set("dinova-dev-session", secret, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
      return response;
    }

    if (devSession === secret) {
      return NextResponse.next();
    }

    // Allow root /superadmin page to load so passkey gate can render, but protect subpaths
    if (pathname !== "/superadmin") {
      return NextResponse.redirect(new URL("/superadmin", request.url));
    }

    return NextResponse.next();
  }

  // Public routes — no auth needed
  if (pathname.startsWith("/order/")) {
    return NextResponse.next();
  }

  // Protect admin routes (except signup)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/signup")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Redirect logged-in users away from login page to dashboard
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/order/:path*", "/superadmin/:path*"],
};
