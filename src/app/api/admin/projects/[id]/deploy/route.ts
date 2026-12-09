import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import {
  ensureDokploySlugDomain,
  latestDeploymentStatus,
  listDeployments,
  readDeploymentLogs,
} from "@/lib/dokploy";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const owner = await requireOwner();
  if (!owner) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });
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
      deployError: projects.deployError,
    })
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (!project) {
    return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });
  }

  if (!project.dokployApplicationId) {
    return NextResponse.json({
      deployStatus: project.deployStatus,
      deployError: project.deployError,
      logs: "",
      deploymentId: null,
    });
  }

  const deployments = await listDeployments(project.dokployApplicationId);
  if ("error" in deployments) {
    return NextResponse.json({ error: deployments.error }, { status: 502 });
  }

  const latest = latestDeploymentStatus(deployments);
  let logs = "";
  if (latest.deploymentId) {
    const logPayload = await readDeploymentLogs(latest.deploymentId, 250);
    if (!("error" in logPayload)) {
      logs = logPayload.logs;
    } else if (latest.errorMessage) {
      logs = latest.errorMessage;
    }
  }

  let previewHost = project.previewHost;
  const portMatch = project.upstreamUrl?.match(/:(\d+)\s*$/);
  const port = portMatch ? Number(portMatch[1]) : 80;
  const domain = await ensureDokploySlugDomain({
    applicationId: project.dokployApplicationId,
    slug: project.slug,
    port: Number.isFinite(port) ? port : 80,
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
      lastSyncedAt: new Date(),
    })
    .where(eq(projects.id, project.id));

  return NextResponse.json({
    deployStatus: latest.status,
    deployError: latest.status === "failed" ? latest.errorMessage : null,
    deploymentId: latest.deploymentId,
    logs,
  });
}
