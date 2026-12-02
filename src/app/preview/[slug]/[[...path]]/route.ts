import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { findPreviewProject } from "@/lib/data";
import { previewNotReady, proxyPreview } from "@/lib/preview-proxy";

async function handle(request: Request, context: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path } = await context.params;
  const user = await getCurrentUser();
  const project = await findPreviewProject(user, slug);

  if (project === "forbidden") {
    return NextResponse.redirect(new URL("/espace", request.url));
  }
  if (!project) {
    return new Response("Projet introuvable.", { status: 404 });
  }
  if (!project.upstreamUrl) {
    return previewNotReady(project.name);
  }

  return proxyPreview(request, project.slug, path, project.upstreamUrl);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
