import { accessPreview, createComment, listPageComments, normalizePagePath, parseCommentDraft } from "@/lib/comments";

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const access = await accessPreview(slug);
  if (!access.ok) {
    return fail(access.status, access.error);
  }

  const pagePath = normalizePagePath(new URL(request.url).searchParams.get("path"));
  if (!pagePath) {
    return fail(400, "Page invalide.");
  }

  const items = await listPageComments(access.user, access.project.id, pagePath);
  return Response.json({
    user: { id: access.user.id, name: access.user.name, role: access.user.role },
    comments: items,
  });
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const access = await accessPreview(slug);
  if (!access.ok) {
    return fail(access.status, access.error);
  }

  const draft = parseCommentDraft(await request.json().catch(() => null));
  if ("error" in draft) {
    return fail(400, draft.error);
  }

  const comment = await createComment(access.user, access.project.id, draft);
  if (!comment) {
    return fail(500, "La remarque n’a pas pu être enregistrée.");
  }

  return Response.json({ comment }, { status: 201 });
}
