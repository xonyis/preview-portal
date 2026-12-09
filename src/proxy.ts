import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/constants";
import { portalOrigin } from "@/lib/portal-url";
import { decryptSession, type Role } from "@/lib/session-token";
import { isReservedSlug } from "@/lib/validators";

function home(role: Role) {
  return role === "OWNER" ? "/admin" : "/espace";
}

function firstSegment(pathname: string) {
  return pathname.split("/").filter(Boolean)[0] ?? "";
}

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, portalOrigin(request)));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decryptSession(request.cookies.get(SESSION_COOKIE)?.value);
  const segment = firstSegment(pathname);

  if (pathname === "/auth/fin") {
    return NextResponse.next();
  }

  if (pathname === "/") {
    return redirectTo(request, session ? home(session.role) : "/login");
  }

  if (pathname.startsWith("/admin")) {
    if (!session) {
      return redirectTo(request, "/login");
    }
    if (session.role !== "OWNER") {
      return redirectTo(request, "/espace");
    }
  }

  if (pathname.startsWith("/preview")) {
    if (!session) {
      return redirectTo(request, "/login");
    }
  }

  if (segment && !isReservedSlug(segment) && !segment.startsWith("_")) {
    if (!session) {
      return redirectTo(request, "/login");
    }
  }

  if (pathname.startsWith("/espace")) {
    if (!session) {
      return redirectTo(request, "/login");
    }
    if (session.role !== "CLIENT") {
      return redirectTo(request, "/admin");
    }
  }

  if (pathname === "/login" && session) {
    return redirectTo(request, home(session.role));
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
