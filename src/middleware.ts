import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic cookie check only.
 *
 * Middleware runs before rendering and cannot reach Postgres, so it does not
 * validate the session. Its job is to avoid rendering a protected page for a
 * visitor with no cookie at all. The authoritative check is a database lookup
 * in the protected layouts (`src/app/app/layout.tsx`, `src/app/admin/(console)/layout.tsx`).
 *
 * Treating this as the security boundary would be a mistake: a forged cookie
 * passes here and fails there.
 */
const CUSTOMER_PREFIX = "/app";
const STAFF_PREFIX = "/admin";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith(CUSTOMER_PREFIX)) {
    if (!request.cookies.get("globify_session")?.value) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // /admin/login must stay reachable while signed out.
  if (pathname.startsWith(STAFF_PREFIX) && pathname !== "/admin/login") {
    if (!request.cookies.get("globify_staff")?.value) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*"],
};
