"use server";

import { redirect } from "next/navigation";

import { authenticate } from "@/lib/auth";
import { createSession, deleteSession } from "@/lib/session";

/** Succès sans redirect serveur : le client anime puis navigue. */
export type LoginState =
  | { error: string }
  | { ok: true; href: "/admin" | "/espace" }
  | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email.includes("@") || password.length === 0) {
    return { error: "Indiquez un e-mail et un mot de passe." };
  }

  if (!process.env.SESSION_SECRET) {
    return { error: "La configuration de session est incomplète." };
  }

  let user: Awaited<ReturnType<typeof authenticate>>;
  try {
    user = await authenticate(email, password);
  } catch (error) {
    console.error("login");
    console.error(error instanceof Error ? error.message : "erreur inconnue");
    return { error: "Connexion impossible. Vérifiez la base de données." };
  }

  if (!user) {
    return { error: "Identifiants incorrects." };
  }

  try {
    await createSession({ userId: user.id, email: user.email, role: user.role });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "session");
    return { error: "Connexion impossible. Vérifiez SESSION_SECRET." };
  }

  return { ok: true, href: user.role === "OWNER" ? "/admin" : "/espace" };
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
