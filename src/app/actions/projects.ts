"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { createDokployApplication, deleteDokployApplication } from "@/lib/dokploy";
import { isUniqueViolation } from "@/lib/db-error";
import { normalizeBranch, normalizeSlug, parseGithubRepo } from "@/lib/validators";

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
  const repo = parseGithubRepo(String(formData.get("repository") ?? ""));
  const branch = normalizeBranch(String(formData.get("branch") ?? ""));

  if (name.length < 2 || name.length > 80) {
    return { error: "Le nom doit faire entre 2 et 80 caractères." };
  }
  if (!slug) {
    return { error: "Indiquez un slug, par exemple atelier-nord." };
  }
  if ("error" in repo) {
    return { error: repo.error };
  }
  if (!branch) {
    return { error: "Branche Git invalide." };
  }

  const db = getDb();
  const [existing] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, slug)).limit(1);
  if (existing) {
    return { error: "Ce slug est déjà utilisé." };
  }

  const created = await createDokployApplication({
    name,
    owner: repo.owner,
    repository: repo.repository,
    branch,
  });
  if ("error" in created) {
    return { error: created.error };
  }

  try {
    await db.insert(projects).values({
      name,
      slug,
      upstreamUrl: created.upstreamUrl,
      dokployApplicationId: created.applicationId,
    });
  } catch (error) {
    await deleteDokployApplication(created.applicationId);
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

  const db = getDb();
  const [project] = await db
    .select({ dokployApplicationId: projects.dokployApplicationId })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (project?.dokployApplicationId) {
    const removed = await deleteDokployApplication(project.dokployApplicationId);
    if ("error" in removed) {
      redirect("/admin?erreur=dokploy");
    }
  }

  await db.delete(projects).where(eq(projects.id, projectId));
  refresh();
}
