import { auth } from "@/auth";
import { NextResponse } from "next/server";

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;

  const needsAdmin = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  const needsAuth = needsAdmin || pathname.startsWith("/account");

  const unauthorized = needsAuth && (!isLoggedIn || (needsAdmin && role !== "ADMIN"));

  if (unauthorized) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Forbidden" }, { status: isLoggedIn ? 403 : 401 });
    }
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/api/admin/:path*"],
};
