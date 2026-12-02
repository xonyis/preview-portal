"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/db";
import { memberships, projects, users } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { isUniqueViolation } from "@/lib/db-error";
import { hashPassword } from "@/lib/password";

export type ActionState = { error?: string; ok?: string } | undefined;

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  revalidatePath("/espace");
}

export async function createClient(_state: ActionState, formData: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  if (!owner) {
    return { error: "Accès refusé." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const projectIds = [...new Set(formData.getAll("projectId").map(String).filter(Boolean))];

  if (name.length < 2 || name.length > 80) {
    return { error: "Le nom doit faire entre 2 et 80 caractères." };
  }
  if (!email.includes("@") || email.length > 160) {
    return { error: "E-mail invalide." };
  }
  if (password.length < 8) {
    return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  }

  const db = getDb();

  if (projectIds.length > 0) {
    const found = await db.select({ id: projects.id }).from(projects).where(inArray(projects.id, projectIds));
    if (found.length !== projectIds.length) {
      return { error: "Un des projets sélectionnés n’existe plus." };
    }
  }

  try {
    const passwordHash = await hashPassword(password);
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({
          name,
          email,
          passwordHash,
          role: "CLIENT",
        })
        .returning({ id: users.id });

      if (!created) {
        throw new Error("Client non créé.");
      }

      if (projectIds.length > 0) {
        await tx.insert(memberships).values(
          projectIds.map((projectId) => ({
            userId: created.id,
            projectId,
          })),
        );
      }
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Un compte existe déjà avec cet e-mail." };
    }
    console.error(error instanceof Error ? error.message : "createClient");
    return { error: "Enregistrement impossible." };
  }

  refresh();
  return { ok: "Client créé. Transmettez-lui l’e-mail et le mot de passe." };
}

export async function addMembership(_state: ActionState, formData: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  if (!owner) {
    return { error: "Accès refusé." };
  }

  const projectId = String(formData.get("projectId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  if (!projectId || !userId) {
    return { error: "Choisissez un client." };
  }

  const db = getDb();
  const [client] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!client || client.role !== "CLIENT") {
    return { error: "Client introuvable." };
  }

  const [project] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) {
    return { error: "Projet introuvable." };
  }

  try {
    await db.insert(memberships).values({ userId, projectId });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Ce client a déjà accès à ce projet." };
    }
    console.error(error instanceof Error ? error.message : "addMembership");
    return { error: "Enregistrement impossible." };
  }

  refresh();
  return { ok: "Accès ajouté." };
}

export async function removeMembership(formData: FormData) {
  const owner = await requireOwner();
  if (!owner) {
    return;
  }

  const projectId = String(formData.get("projectId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  if (!projectId || !userId) {
    return;
  }

  await getDb()
    .delete(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.projectId, projectId)));
  refresh();
}

export async function resetClientPassword(_state: ActionState, formData: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  if (!owner) {
    return { error: "Accès refusé." };
  }

  const userId = String(formData.get("userId") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) {
    return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  }

  const [client] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.role, "CLIENT")))
    .limit(1);

  if (!client) {
    return { error: "Client introuvable." };
  }

  await getDb()
    .update(users)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(users.id, userId));

  return { ok: "Mot de passe mis à jour." };
}
