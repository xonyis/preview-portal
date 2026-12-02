"use client";

import { useActionState } from "react";

import { login, type LoginState } from "@/app/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);

  return (
    <form action={action} className="w-full max-w-sm">
      <h1 className="font-display text-4xl font-medium tracking-tight">Connexion</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Propriétaire ou client. Le premier passage avec le compte d’environnement crée le propriétaire.
      </p>

      <label className="mt-8 block text-sm font-medium" htmlFor="email">
        E-mail
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        required
        className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-moss"
      />

      <label className="mt-4 block text-sm font-medium" htmlFor="password">
        Mot de passe
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-moss"
      />

      {state?.error ? (
        <p className="mt-4 text-sm text-clay" role="alert">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 h-11 w-full rounded-full bg-ink text-sm font-medium text-paper disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
