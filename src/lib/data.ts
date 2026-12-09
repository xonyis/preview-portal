import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { memberships, projects, users } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";

export type DeployStatus = "deploying" | "online" | "failed";

export type ProjectCard = {
  id: string;
  name: string;
  slug: string;
  previewHost: string | null;
  upstreamUrl: string | null;
  deployStatus: DeployStatus;
};

export async function listVisibleProjects(user: CurrentUser): Promise<ProjectCard[]> {
  const db = getDb();
  const columns = {
    id: projects.id,
    name: projects.name,
    slug: projects.slug,
    previewHost: projects.previewHost,
    upstreamUrl: projects.upstreamUrl,
    deployStatus: projects.deployStatus,
  };

  if (user.role === "OWNER") {
    return db.select(columns).from(projects).orderBy(asc(projects.name));
  }

  return db
    .select(columns)
    .from(projects)
    .innerJoin(memberships, eq(memberships.projectId, projects.id))
    .where(and(eq(memberships.userId, user.id), eq(projects.deployStatus, "online")))
    .orderBy(asc(projects.name));
}

export async function listProjectsWithMembers() {
  const db = getDb();
  const projectRows = await db
    .select({
      id: projects.id,
      name: projects.name,
      slug: projects.slug,
      previewHost: projects.previewHost,
      upstreamUrl: projects.upstreamUrl,
      deployStatus: projects.deployStatus,
      githubOwner: projects.githubOwner,
      githubRepo: projects.githubRepo,
      githubBranch: projects.githubBranch,
      deployError: projects.deployError,
      dokployApplicationId: projects.dokployApplicationId,
    })
    .from(projects)
    .orderBy(asc(projects.name));

  const memberRows = await db
    .select({
      projectId: memberships.projectId,
      userId: users.id,
      name: users.name,
      email: users.email,
    })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .orderBy(asc(users.name));

  return projectRows.map((project) => ({
    ...project,
    members: memberRows.filter((member) => member.projectId === project.id),
  }));
}

export async function listClients() {
  const db = getDb();
  const clientRows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(users)
    .where(eq(users.role, "CLIENT"))
    .orderBy(asc(users.name));

  const links = await db
    .select({
      userId: memberships.userId,
      projectId: projects.id,
      projectName: projects.name,
    })
    .from(memberships)
    .innerJoin(projects, eq(projects.id, memberships.projectId))
    .orderBy(asc(projects.name));

  return clientRows.map((client) => ({
    ...client,
    projects: links
      .filter((link) => link.userId === client.id)
      .map((link) => ({ id: link.projectId, name: link.projectName })),
  }));
}

export async function findPreviewProject(user: CurrentUser, slug: string) {
  const db = getDb();
  const [project] = await db
    .select({
      id: projects.id,
      name: projects.name,
      slug: projects.slug,
      upstreamUrl: projects.upstreamUrl,
      deployStatus: projects.deployStatus,
    })
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    return null;
  }

  if (user.role === "OWNER") {
    return project;
  }

  if (project.deployStatus !== "online") {
    return null;
  }

  const [membership] = await db
    .select({ userId: memberships.userId })
    .from(memberships)
    .where(and(eq(memberships.userId, user.id), eq(memberships.projectId, project.id)))
    .limit(1);

  return membership ? project : "forbidden";
}

export async function accessToPreviewHost(user: CurrentUser, host: string) {
  const db = getDb();
  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.previewHost, host))
    .limit(1);

  if (!project) {
    return "missing" as const;
  }

  if (user.role === "OWNER") {
    return "ok" as const;
  }

  const [membership] = await db
    .select({ userId: memberships.userId })
    .from(memberships)
    .where(and(eq(memberships.userId, user.id), eq(memberships.projectId, project.id)))
    .limit(1);

  return membership ? ("ok" as const) : ("forbidden" as const);
}
