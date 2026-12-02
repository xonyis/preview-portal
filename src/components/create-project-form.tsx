"use client";

import { useActionState } from "react";

import { createProject, type ActionState } from "@/app/actions/projects";
import { Field } from "@/components/field";

export function CreateProjectForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProject, undefined);

  return (
    <form action={action} className="rounded-3xl border border-line bg-white p-5">
      <h2 className="font-display text-2xl">Nouveau projet</h2>
      <div className="mt-5 grid gap-4">
        <Field label="Nom" name="name" required placeholder="Atelier Nord" autoComplete="off" />
        <Field
          label="Slug"
          name="slug"
          placeholder="atelier-nord"
          autoComplete="off"
          hint="Identifiant court du projet. Les espaces deviennent des tirets."
        />
        <Field
          label="Adresse interne"
          name="upstreamUrl"
          placeholder="http://atelier-nord:3000"
          autoComplete="off"
          hint="Adresse du conteneur sur le réseau Docker. Aucun nom de domaine : le client passe par le portail."
        />
      </div>
      {state?.error ? (
        <p className="mt-4 text-sm text-clay" role="alert">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-5 h-11 rounded-full bg-ink px-5 text-sm font-medium text-paper disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Création…" : "Créer le projet"}
      </button>
    </form>
  );
}
