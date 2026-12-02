import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "@/db";
import { users } from "@/db/schema";
import { accessToPreviewHost } from "@/lib/data";
import type { CurrentUser } from "@/lib/auth";
import { getSession } from "@/lib/session";

function portalOrigin(request: Request) {
  return process.env.APP_URL || new URL(request.url).origin;
}

function previewHost(request: Request) {
  const forwarded = request.headers.get("x-forwarded-host") ?? "";
  return forwarded.split(",")[0]?.trim().toLowerCase().replace(/:\d+$/, "") ?? "";
}

export async function GET(request: Request) {
  const login = new URL("/login", portalOrigin(request));
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(login);
  }

  const [user] = await getDb()
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!user) {
    return NextResponse.redirect(login);
  }

  const host = previewHost(request);
  if (!host) {
    return new NextResponse(null, { status: 400 });
  }

  const currentUser: CurrentUser = user;
  const access = await accessToPreviewHost(currentUser, host);
  if (access === "ok") {
    return new NextResponse(null, {
      status: 200,
      headers: {
        "x-user-id": user.id,
        "x-user-role": user.role,
      },
    });
  }

  if (access === "missing") {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.redirect(new URL("/espace", portalOrigin(request)));
}
