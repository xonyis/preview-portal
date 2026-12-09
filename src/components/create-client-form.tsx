"use client";

import { useActionState, useEffect, useRef } from "react";

import { createClient, type ActionState } from "@/app/actions/clients";
import { Mascot } from "@/components/brand";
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
    <form
      ref={formRef}
      action={action}
      className="relative rounded-[32px] bg-ink p-7 text-white sm:p-10 [&_*:focus-visible]:outline-white"
    >
      {/* Étoile centrée sur le coin haut droit (~moitié dehors), comme nouveau projet. */}
      <Mascot
        variant="etoile"
        width={132}
        className="pointer-events-none absolute top-0 right-0 z-10 w-[88px] translate-x-[38%] -translate-y-[42%] rotate-[8deg] sm:w-[120px]"
      />

      <h2 className="display text-[56px] sm:text-[72px]">
        Nouveau <span className="display-accent">client</span>
      </h2>

      <div className="mt-8 grid gap-x-6 gap-y-6 md:grid-cols-3">
        <Field dark label="Nom" name="name" required placeholder="Camille Durand" autoComplete="off" />
        <Field dark label="E-mail" name="email" type="email" required placeholder="camille@exemple.fr" autoComplete="off" />
        <Field
          dark
          label="Mot de passe"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          hint="8 caractères minimum. Vous le transmettez au client."
        />
      </div>

      <fieldset className="mt-8">
        <legend className="label text-white">Projets accessibles</legend>
        {projects.length === 0 ? (
          <p className="mt-2 text-sm text-white/60">
            Aucun projet pour l’instant. Vous pourrez lier le client ensuite.
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-3">
            {projects.map((project) => (
              <li key={project.id}>
                <label className="group/chip flex cursor-pointer items-center gap-3 rounded-full border-2 border-white/25 py-2 pr-5 pl-2.5 text-sm font-semibold transition duration-300 hover:border-pink has-checked:border-lime has-checked:bg-lime has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
                  <input type="checkbox" name="projectId" value={project.id} className="peer sr-only" />
                  {/* Pastille : vide au repos, coche noire quand le projet est sélectionné. */}
                  <span
                    aria-hidden
                    className="grid size-6 place-items-center rounded-full border-2 border-white/40 text-transparent transition duration-300 group-has-checked/chip:border-ink group-has-checked/chip:bg-ink group-has-checked/chip:text-lime"
                  >
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  {project.name}
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-pink group h-12 px-8 hover:bg-white hover:text-ink"
        >
          {pending ? "Création…" : "Créer le client"}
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
        {state?.ok ? (
          <p className="rounded-2xl bg-lime px-4 py-3 text-sm font-medium text-ink" role="status">
            {state.ok}
          </p>
        ) : null}
      </div>
    </form>
  );
}
