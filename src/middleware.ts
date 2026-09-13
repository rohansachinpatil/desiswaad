import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only guard /admin routes
  if (pathname.startsWith("/admin")) {
    const isLoginPage = pathname === "/admin/login";

    // Check for admin session or supabase session cookie
    const adminSessionCookie = request.cookies.get("desiswaad_admin_session");
    const supabaseAuthCookie = request.cookies
      .getAll()
      .find((c) => c.name.includes("sb-") && c.name.includes("-auth-token"));

    const hasSession = !!adminSessionCookie?.value || !!supabaseAuthCookie?.value;

    if (!isLoginPage && !hasSession) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isLoginPage && hasSession) {
      const dashboardUrl = new URL("/admin/dashboard", request.url);
      return NextResponse.redirect(dashboardUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
