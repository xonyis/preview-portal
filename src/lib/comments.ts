import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { comments, users } from "@/db/schema";
import { getViewer, type CurrentUser } from "@/lib/auth";
import { findPreviewProject } from "@/lib/data";

export type CommentDto = {
  id: string;
  authorId: string;
  authorName: string;
  pagePath: string;
  selector: string;
  elementLabel: string;
  offsetX: number;
  offsetY: number;
  body: string;
  createdAt: string;
  resolvedAt: string | null;
  canDelete: boolean;
};

export type CommentDraft = {
  pagePath: string;
  selector: string;
  elementLabel: string;
  offsetX: number;
  offsetY: number;
  body: string;
};

type CommentRow = {
  id: string;
  authorId: string;
  authorName: string;
  pagePath: string;
  selector: string;
  elementLabel: string;
  offsetX: number;
  offsetY: number;
  body: string;
  createdAt: Date;
  resolvedAt: Date | null;
};

function percent(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 100) {
    return null;
  }
  return number;
}

export function normalizePagePath(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.length > 400) {
    return null;
  }
  if (/[?#\\\s]/.test(path)) {
    return null;
  }
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

export function parseCommentDraft(input: unknown): CommentDraft | { error: string } {
  if (!input || typeof input !== "object") {
    return { error: "Remarque invalide." };
  }

  const source = input as Record<string, unknown>;
  const pagePath = normalizePagePath(source.pagePath);
  const selector = typeof source.selector === "string" ? source.selector.trim() : "";
  const elementLabel = typeof source.elementLabel === "string" ? source.elementLabel.trim() : "";
  const body = typeof source.body === "string" ? source.body.trim() : "";
  const offsetX = percent(source.offsetX);
  const offsetY = percent(source.offsetY);

  if (!pagePath) {
    return { error: "Page invalide." };
  }
  if (!selector || selector.length > 800 || /[<\r\n]/.test(selector)) {
    return { error: "Élément invalide." };
  }
  if (!elementLabel || elementLabel.length > 160) {
    return { error: "Élément invalide." };
  }
  if (!body) {
    return { error: "Écrivez une remarque." };
  }
  if (body.length > 2000) {
    return { error: "2 000 caractères maximum." };
  }
  if (offsetX === null || offsetY === null) {
    return { error: "Élément invalide." };
  }

  return { pagePath, selector, elementLabel, offsetX, offsetY, body };
}

function serialize(row: CommentRow, user: CurrentUser): CommentDto {
  return {
    id: row.id,
    authorId: row.authorId,
    authorName: row.authorName,
    pagePath: row.pagePath,
    selector: row.selector,
    elementLabel: row.elementLabel,
    offsetX: row.offsetX,
    offsetY: row.offsetY,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    canDelete: user.role === "OWNER" || user.id === row.authorId,
  };
}

export async function accessPreview(slug: string) {
  const user = await getViewer();
  if (!user) {
    return { ok: false as const, status: 401, error: "Connexion requise." };
  }

  const project = await findPreviewProject(user, slug);
  if (project === "forbidden") {
    return { ok: false as const, status: 403, error: "Ce projet ne vous est pas ouvert." };
  }
  if (!project) {
    return { ok: false as const, status: 404, error: "Projet introuvable." };
  }

  return { ok: true as const, user, project };
}

async function readComment(projectId: string, commentId: string) {
  const [row] = await getDb()
    .select({
      id: comments.id,
      authorId: comments.authorId,
      authorName: users.name,
      pagePath: comments.pagePath,
      selector: comments.selector,
      elementLabel: comments.elementLabel,
      offsetX: comments.offsetX,
      offsetY: comments.offsetY,
      body: comments.body,
      createdAt: comments.createdAt,
      resolvedAt: comments.resolvedAt,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.id, commentId), eq(comments.projectId, projectId)))
    .limit(1);

  return row ?? null;
}

export async function listPageComments(user: CurrentUser, projectId: string, pagePath: string) {
  const rows = await getDb()
    .select({
      id: comments.id,
      authorId: comments.authorId,
      authorName: users.name,
      pagePath: comments.pagePath,
      selector: comments.selector,
      elementLabel: comments.elementLabel,
      offsetX: comments.offsetX,
      offsetY: comments.offsetY,
      body: comments.body,
      createdAt: comments.createdAt,
      resolvedAt: comments.resolvedAt,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.projectId, projectId), eq(comments.pagePath, pagePath)))
    .orderBy(asc(comments.createdAt));

  return rows.map((row) => serialize(row, user));
}

export async function createComment(user: CurrentUser, projectId: string, draft: CommentDraft) {
  const [created] = await getDb()
    .insert(comments)
    .values({
      projectId,
      authorId: user.id,
      pagePath: draft.pagePath,
      selector: draft.selector,
      elementLabel: draft.elementLabel,
      offsetX: draft.offsetX,
      offsetY: draft.offsetY,
      body: draft.body,
    })
    .returning({ id: comments.id });

  const row = created ? await readComment(projectId, created.id) : null;
  return row ? serialize(row, user) : null;
}

export async function setCommentResolved(user: CurrentUser, projectId: string, commentId: string, resolved: boolean) {
  const existing = await readComment(projectId, commentId);
  if (!existing) {
    return null;
  }

  await getDb()
    .update(comments)
    .set({ resolvedAt: resolved ? new Date() : null })
    .where(and(eq(comments.id, commentId), eq(comments.projectId, projectId)));

  const row = await readComment(projectId, commentId);
  return row ? serialize(row, user) : null;
}

export async function deleteComment(user: CurrentUser, projectId: string, commentId: string) {
  const existing = await readComment(projectId, commentId);
  if (!existing) {
    return "missing" as const;
  }
  if (user.role !== "OWNER" && existing.authorId !== user.id) {
    return "forbidden" as const;
  }

  await getDb()
    .delete(comments)
    .where(and(eq(comments.id, commentId), eq(comments.projectId, projectId)));

  return "ok" as const;
}
