"use client";

import { useActionState } from "react";

import { createProject, type ActionState } from "@/app/actions/projects";
import { Mascot } from "@/components/brand";
import { Field } from "@/components/field";

export function CreateProjectForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProject, undefined);

  return (
    <form
      action={action}
      className="relative rounded-[32px] bg-ink p-7 text-white sm:p-10 [&_*:focus-visible]:outline-white"
    >
      {/* Étoile centrée sur le coin haut droit (~moitié dehors). */}
      <Mascot
        variant="etoile"
        width={132}
        className="pointer-events-none absolute top-0 right-0 z-10 w-[88px] translate-x-[38%] -translate-y-[42%] rotate-[8deg] sm:w-[120px]"
      />

      <h2 className="display text-[56px] sm:text-[72px]">
        Nouveau <span className="display-accent">projet</span>
      </h2>

      <div className="mt-8 grid gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.5fr_0.7fr]">
        <Field dark label="Nom" name="name" required placeholder="Atelier Nord" autoComplete="off" />
        <Field
          dark
          label="Slug"
          name="slug"
          placeholder="atelier-nord"
          autoComplete="off"
          hint="Identifiant court. Les espaces deviennent des tirets."
        />
        <Field
          dark
          label="Dépôt GitHub"
          name="repository"
          required
          placeholder="https://github.com/compte/depot"
          autoComplete="off"
          hint="Le portail crée l’application dans Dokploy et lance le déploiement. Aucun domaine public."
        />
        <Field dark label="Branche" name="branch" defaultValue="master" autoComplete="off" />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-pink group h-12 px-8 hover:bg-white hover:text-ink"
        >
          {pending ? "Création…" : "Créer le projet"}
          {pending ? null : (
            <span aria-hidden className="transition duration-300 group-hover:translate-x-1">
              →
            </span>
          )}
        </button>
        {state?.error ? (
          <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
