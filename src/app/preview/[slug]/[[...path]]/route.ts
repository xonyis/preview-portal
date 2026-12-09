import { NextResponse } from "next/server";

import { portalUrl } from "@/lib/portal-url";

async function handle(request: Request, context: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path } = await context.params;
  const suffix = (path ?? []).filter(Boolean).map(encodeURIComponent).join("/");
  const target = portalUrl(request, `/${encodeURIComponent(slug)}${suffix ? `/${suffix}` : "/"}`);
  target.search = new URL(request.url).search;
  return NextResponse.redirect(target, 308);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
