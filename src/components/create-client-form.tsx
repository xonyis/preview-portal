"use client";

import { useActionState, useEffect, useRef } from "react";

import { createClient, type ActionState } from "@/app/actions/clients";
import { Field } from "@/components/field";

export function CreateClientForm({ projects }: { projects: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createClient, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="rounded-3xl border border-line bg-white p-5">
      <h2 className="font-display text-2xl">Nouveau client</h2>
      <div className="mt-5 grid gap-4">
        <Field label="Nom" name="name" required autoComplete="off" />
        <Field label="E-mail" name="email" type="email" required autoComplete="off" />
        <Field
          label="Mot de passe"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="8 caractères minimum. Vous le transmettez au client."
        />
      </div>
      <fieldset className="mt-5">
        <legend className="text-sm font-medium">Projets accessibles</legend>
        {projects.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aucun projet pour l’instant. Vous pourrez lier le client ensuite.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {projects.map((project) => (
              <li key={project.id}>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" name="projectId" value={project.id} className="size-4 accent-moss" />
                  {project.name}
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      {state?.error ? (
        <p className="mt-4 text-sm text-clay" role="alert">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p className="mt-4 text-sm text-moss" role="status">
          {state.ok}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-5 h-11 rounded-full bg-ink px-5 text-sm font-medium text-paper disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Création…" : "Créer le client"}
      </button>
    </form>
  );
}
