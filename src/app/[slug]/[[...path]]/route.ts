import { isReservedSlug } from "@/lib/validators";
import { handleProjectPreview } from "@/lib/preview-handler";

async function handle(request: Request, context: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path } = await context.params;
  if (isReservedSlug(slug) || slug.startsWith("_")) {
    return new Response("Not Found", { status: 404 });
  }
  return handleProjectPreview(request, slug, path);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
