import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/constants";
import { decryptSession, type Role } from "@/lib/session-token";
import { isReservedSlug } from "@/lib/validators";

function home(role: Role) {
  return role === "OWNER" ? "/admin" : "/espace";
}

function firstSegment(pathname: string) {
  return pathname.split("/").filter(Boolean)[0] ?? "";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decryptSession(request.cookies.get(SESSION_COOKIE)?.value);
  const segment = firstSegment(pathname);

  if (pathname === "/auth/fin") {
    return NextResponse.next();
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL(session ? home(session.role) : "/login", request.url));
  }

  if (pathname.startsWith("/admin")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session.role !== "OWNER") {
      return NextResponse.redirect(new URL("/espace", request.url));
    }
  }

  if (pathname.startsWith("/preview")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // Preview projet : /{slug}/… (hors routes réservées du portail)
  if (segment && !isReservedSlug(segment) && !segment.startsWith("_")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  if (pathname.startsWith("/espace")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session.role !== "CLIENT") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL(home(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/admin",
    "/admin/:path*",
    "/espace",
    "/espace/:path*",
    "/preview/:path*",
    "/login",
    "/auth/fin",
    "/:slug",
    "/:slug/:path*",
  ],
};
