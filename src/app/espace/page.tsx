import type { Metadata } from "next";
import { Suspense } from "react";

import { getCurrentUser } from "@/lib/auth";
import { listVisibleProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Mes projets",
};

export default function EspacePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <EspaceContent />
    </Suspense>
  );
}

async function EspaceContent() {
  const user = await getCurrentUser();
  if (user.role !== "CLIENT") {
    return null;
  }

  const projects = await listVisibleProjects(user);

  return (
    <div>
      <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">Espace client</p>
      <h1 className="font-display mt-2 text-4xl font-medium tracking-tight">Mes projets</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
        Bonjour {user.name}. Ici, seulement les projets qui vous sont ouverts. Sur une preview, le bouton
        Commenter permet de pointer une section ou un bouton.
      </p>

      {projects.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-line px-5 py-8 text-sm text-muted">
          Aucun projet ne vous est attribué pour le moment.
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id} className="rounded-3xl border border-line bg-white p-6">
              <h2 className="font-display text-3xl">{project.name}</h2>
              <a
                className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-paper"
                href={`/preview/${project.slug}`}
              >
                Ouvrir la preview
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
