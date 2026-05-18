import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
const SESSION_COOKIE = "synergy_session";
const GUEST_COOKIE = "synergy_guest";

async function getRole(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET)
    );
    return payload.role as string;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = await getRole(req);

  if (pathname.startsWith("/admin")) {
    if (!role) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (role === "CUSTOMER") {
      return NextResponse.redirect(new URL("/portal", req.url));
    }
  }

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    if (role === "CUSTOMER") {
      return NextResponse.next();
    }
    if (!req.cookies.get(GUEST_COOKIE)?.value) {
      const init = new URL("/api/portal/guest/init", req.url);
      init.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(init);
    }
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-pathname", pathname);
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/portal", "/portal/:path*"],
};
