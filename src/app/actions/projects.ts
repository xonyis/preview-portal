"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { isUniqueViolation } from "@/lib/db-error";
import { normalizeSlug, normalizeUpstream } from "@/lib/validators";

export type ActionState = { error?: string; ok?: string } | undefined;

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/espace");
}

export async function createProject(_state: ActionState, formData: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  if (!owner) {
    return { error: "Accès refusé." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "");
  const slug = normalizeSlug(slugInput || name);
  const upstreamResult = normalizeUpstream(String(formData.get("upstreamUrl") ?? ""));

  if (name.length < 2 || name.length > 80) {
    return { error: "Le nom doit faire entre 2 et 80 caractères." };
  }
  if (!slug) {
    return { error: "Indiquez un slug, par exemple atelier-nord." };
  }
  if ("error" in upstreamResult) {
    return { error: upstreamResult.error };
  }

  try {
    await getDb().insert(projects).values({
      name,
      slug,
      upstreamUrl: upstreamResult.url,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Ce slug est déjà utilisé." };
    }
    console.error(error instanceof Error ? error.message : "createProject");
    return { error: "Enregistrement impossible." };
  }

  refresh();
  redirect("/admin");
}

export async function deleteProject(formData: FormData) {
  const owner = await requireOwner();
  if (!owner) {
    redirect("/espace");
  }

  const projectId = String(formData.get("projectId") ?? "");
  if (!projectId) {
    redirect("/admin");
  }

  await getDb().delete(projects).where(eq(projects.id, projectId));
  refresh();
}
