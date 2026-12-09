import { NextResponse } from "next/server";

import { handleProjectPreview } from "@/lib/preview-handler";

async function handle(request: Request, context: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path } = await context.params;
  const url = new URL(request.url);
  const suffix = (path ?? []).filter(Boolean).map(encodeURIComponent).join("/");
  const target = new URL(`/${encodeURIComponent(slug)}${suffix ? `/${suffix}` : "/"}`, url.origin);
  target.search = url.search;
  // Ancienne URL /preview/{slug} → /{slug}/ (slash + rewrite CSS pour tous les projets)
  if (request.method === "GET" || request.method === "HEAD") {
    return NextResponse.redirect(target, 308);
  }
  return handleProjectPreview(request, slug, path);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
