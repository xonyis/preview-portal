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

  // Preview projet en URL publique /{slug}/… → rewrite interne /preview/{slug}/…
  // Ne pas rediriger /slug/ → /slug : les sites type BATISO forcent le slash
  // et ça boucle. STARK n’a pas ce script, d’où l’écart.
  if (
    segment &&
    !isReservedSlug(segment) &&
    !segment.startsWith("_") &&
    !pathname.startsWith("/preview/")
  ) {
    if (!session) {
      return redirectTo(request, "/login");
    }
    const url = request.nextUrl.clone();
    url.pathname = `/preview${pathname}`.replace(/\/{2,}/g, "/");
    const headers = new Headers(request.headers);
    headers.set("x-public-pathname", pathname);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  if (pathname.startsWith("/preview")) {
    if (!session) {
      return redirectTo(request, "/login");
    }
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
    "/preview",
    "/preview/:path*",
    "/login",
    "/auth/fin",
    "/:slug",
    "/:slug/",
    "/:slug/:path*",
  ],
};
