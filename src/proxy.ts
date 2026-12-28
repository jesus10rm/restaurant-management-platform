import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { findAdminForSession } from "@/lib/admin-identity";

export default auth(async (req) => {
  const isLoggedIn = !!(await findAdminForSession(req.auth));
  const { pathname } = req.nextUrl;
  const isLoginPage = pathname === "/login";

  if (pathname.startsWith("/admin") && !isLoggedIn) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/admin", req.nextUrl));
  }
});

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
