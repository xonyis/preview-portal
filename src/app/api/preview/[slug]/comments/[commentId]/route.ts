import { accessPreview, deleteComment, setCommentResolved } from "@/lib/comments";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(status: number, error: string) {
  return Response.json({ error }, { status });
}

async function contextOf(context: { params: Promise<{ slug: string; commentId: string }> }) {
  const { slug, commentId } = await context.params;
  if (!UUID.test(commentId)) {
    return fail(404, "Commentaire introuvable.");
  }

  const access = await accessPreview(slug);
  if (!access.ok) {
    return fail(access.status, access.error);
  }

  return { access, commentId };
}

export async function PATCH(request: Request, context: { params: Promise<{ slug: string; commentId: string }> }) {
  const ready = await contextOf(context);
  if (ready instanceof Response) {
    return ready;
  }

  const payload = (await request.json().catch(() => null)) as { resolved?: unknown } | null;
  if (!payload || typeof payload.resolved !== "boolean") {
    return fail(400, "Remarque invalide.");
  }

  const comment = await setCommentResolved(ready.access.user, ready.access.project.id, ready.commentId, payload.resolved);
  if (!comment) {
    return fail(404, "Commentaire introuvable.");
  }

  return Response.json({ comment });
}

export async function DELETE(_request: Request, context: { params: Promise<{ slug: string; commentId: string }> }) {
  const ready = await contextOf(context);
  if (ready instanceof Response) {
    return ready;
  }

  const result = await deleteComment(ready.access.user, ready.access.project.id, ready.commentId);
  if (result === "missing") {
    return fail(404, "Commentaire introuvable.");
  }
  if (result === "forbidden") {
    return fail(403, "Vous ne pouvez pas supprimer cette remarque.");
  }

  return new Response(null, { status: 204 });
}
