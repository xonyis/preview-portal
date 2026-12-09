"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import {
  createDokployApplication,
  deleteDokployApplication,
  ensurePortalSlugRoute,
  latestDeploymentStatus,
  listDeployments,
  readDeploymentLogs,
  redeployApplication,
  resolveDokployUpstream,
} from "@/lib/dokploy";
import { isUniqueViolation } from "@/lib/db-error";
import { isReservedSlug, normalizeBranch, normalizeSlug, parseGithubRepo } from "@/lib/validators";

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
  const buildType = String(formData.get("buildType") ?? "static").trim() === "nixpacks" ? ("nixpacks" as const) : ("static" as const);

  if (name.length < 2 || name.length > 80) {
    return { error: "Le nom doit faire entre 2 et 80 caractères." };
  }
  if (!slug) {
    return { error: "Indiquez un slug, par exemple atelier-nord." };
  }
  if (isReservedSlug(slug)) {
    return { error: `Le slug « ${slug} » est réservé par le portail.` };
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
    slug,
    owner: repo.owner,
    repository: repo.repository,
    branch,
    buildType,
  });
  if ("error" in created) {
    return { error: created.error };
  }

  try {
    await db.insert(projects).values({
      name,
      slug,
      previewHost: created.previewHost,
      upstreamUrl: created.upstreamUrl,
      dokployApplicationId: created.applicationId,
      deployStatus: "deploying",
      githubOwner: repo.owner,
      githubRepo: repo.repository,
      githubBranch: branch,
      deployError: null,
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

export async function syncProjectDeploy(projectId: string) {
  const owner = await requireOwner();
  if (!owner) {
    return { error: "Accès refusé." as const };
  }

  if (!projectId) {
    return { error: "Projet introuvable." as const };
  }

  const db = getDb();
  const [project] = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      upstreamUrl: projects.upstreamUrl,
      previewHost: projects.previewHost,
      dokployApplicationId: projects.dokployApplicationId,
      deployStatus: projects.deployStatus,
    })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project?.dokployApplicationId) {
    return { error: "Aucune application Dokploy liée." as const };
  }

  const deployments = await listDeployments(project.dokployApplicationId);
  if ("error" in deployments) {
    return { error: deployments.error };
  }

  const latest = latestDeploymentStatus(deployments);
  let logs = "";
  if (latest.deploymentId) {
    const logPayload = await readDeploymentLogs(latest.deploymentId, 250);
    if (!("error" in logPayload)) {
      logs = logPayload.logs;
    }
  }

  let previewHost = project.previewHost;
  let upstreamUrl = project.upstreamUrl;
  const upstream = await resolveDokployUpstream(project.dokployApplicationId, project.slug);
  const port = !("error" in upstream) ? upstream.port : 80;
  if (!("error" in upstream)) {
    upstreamUrl = upstream.upstreamUrl;
  }

  const domain = await ensurePortalSlugRoute({
    applicationId: project.dokployApplicationId,
    slug: project.slug,
    port,
  });
  if (!("error" in domain) && !("skipped" in domain)) {
    previewHost = domain.previewHost;
  }

  await db
    .update(projects)
    .set({
      deployStatus: latest.status,
      deployError: latest.status === "failed" ? latest.errorMessage : null,
      previewHost,
      upstreamUrl,
      lastSyncedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  refresh();
  return {
    ok: true as const,
    deployStatus: latest.status,
    deployError: latest.status === "failed" ? latest.errorMessage : null,
    deploymentId: latest.deploymentId,
    logs,
  };
}

export async function retryProjectDeploy(formData: FormData) {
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
    .select({
      id: projects.id,
      name: projects.name,
      dokployApplicationId: projects.dokployApplicationId,
    })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project?.dokployApplicationId) {
    redirect("/admin?erreur=dokploy");
  }

  const redeployed = await redeployApplication(project.dokployApplicationId, project.name);
  if ("error" in redeployed) {
    await db
      .update(projects)
      .set({
        deployStatus: "failed",
        deployError: redeployed.error,
        lastSyncedAt: new Date(),
      })
      .where(eq(projects.id, project.id));
    refresh();
    redirect("/admin?erreur=dokploy");
  }

  await db
    .update(projects)
    .set({
      deployStatus: "deploying",
      deployError: null,
      lastSyncedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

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
      // On continue quand même : l’app a souvent déjà été retirée à la main dans Dokploy.
      console.error(removed.error);
    }
  }

  await db.delete(projects).where(eq(projects.id, projectId));
  refresh();
  redirect("/admin");
}
