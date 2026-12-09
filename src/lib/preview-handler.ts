import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { findPreviewProject } from "@/lib/data";
import { previewNotReady, proxyPreview } from "@/lib/preview-proxy";

export async function handleProjectPreview(
  request: Request,
  slug: string,
  path: string[] | undefined,
) {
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
