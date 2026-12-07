import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import { count, eq } from "drizzle-orm";
import { cache } from "react";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { users } from "@/db/schema";
import { isUniqueViolation } from "@/lib/db-error";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getSession } from "@/lib/session";
import type { Role } from "@/lib/session-token";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function credentialsMatch(email: string, password: string) {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedEmail || !expectedPassword) {
    return false;
  }

  const emailOk = timingSafeEqual(digest(email), digest(expectedEmail));
  const passwordOk = timingSafeEqual(digest(password), digest(expectedPassword));
  return emailOk && passwordOk;
}

async function findUserById(userId: string) {
  const [user] = await getDb()
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}

export const getViewer = cache(async () => {
  const session = await getSession();
  if (!session) {
    return null;
  }

  return findUserById(session.userId);
});

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const user = await findUserById(session.userId);
  if (!user) {
    redirect("/auth/fin");
  }

  return user;
});

export async function requireOwner() {
  const user = await getCurrentUser();
  if (user.role !== "OWNER") {
    return null;
  }
  return user;
}

export async function authenticate(email: string, password: string): Promise<CurrentUser | null> {
  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (existing) {
    const ok = await verifyPassword(password, existing.passwordHash);
    if (!ok) {
      return null;
    }
    return {
      id: existing.id,
      email: existing.email,
      name: existing.name,
      role: existing.role,
    };
  }

  const [row] = await db.select({ value: count() }).from(users);
  if (Number(row?.value ?? 0) > 0 || !credentialsMatch(email, password)) {
    return null;
  }

  const passwordHash = await hashPassword(password);

  try {
    const [created] = await db
      .insert(users)
      .values({
        email,
        name: "Propriétaire",
        passwordHash,
        role: "OWNER",
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
      });
    return created ?? null;
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error;
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return null;
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }
}
