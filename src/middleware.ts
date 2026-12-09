import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const LOGIN_ROUTES = new Set(["/login", "/admin/login", "/chef/login"]);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const isAuthenticated = Boolean(session?.user?.id);

  // Let the login pages render even when an old JWT exists. This avoids a
  // redirect loop when the account was deactivated or its role changed.
  if (LOGIN_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  // Middleware only handles missing sessions. Server page guards and server
  // actions check the current database role, since JWT role claims can be stale.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/chef" || pathname.startsWith("/chef/")) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/chef/login", req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/login",
    "/admin",
    "/admin/:path*",
    "/chef",
    "/chef/:path*",
  ],
};
