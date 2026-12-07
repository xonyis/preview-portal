import type { Metadata } from "next";
import { Suspense } from "react";

import { deleteProject } from "@/app/actions/projects";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { CreateProjectForm } from "@/components/create-project-form";
import { MembershipControls } from "@/components/membership-controls";
import { getCurrentUser } from "@/lib/auth";
import { listClients, listProjectsWithMembers } from "@/lib/data";

export const metadata: Metadata = {
  title: "Projets",
};

export default function AdminPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
      <AdminProjects searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminProjects({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const user = await getCurrentUser();
  if (user.role !== "OWNER") {
    return null;
  }

  const [projects, clients] = await Promise.all([listProjectsWithMembers(), listClients()]);

  return (
    <div className="grid gap-8 xl:grid-cols-[320px_1fr]">
      <div>
        <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">Console</p>
        <h1 className="font-display mt-2 text-4xl font-medium tracking-tight">Projets</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Un client ne voit que les projets qui lui sont attribués. Créer un projet crée aussi son application
          Dokploy. Sur la preview, chacun peut commenter une section ou un bouton.
        </p>
        {erreur === "dokploy" ? (
          <p className="mt-4 text-sm text-clay" role="alert">
            Dokploy n’a pas pu supprimer l’application. Le projet est toujours là.
          </p>
        ) : null}
        <div className="mt-6">
          <CreateProjectForm />
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="self-start rounded-3xl border border-dashed border-line px-5 py-8 text-sm text-muted">
          Aucun projet. Créez-en un, puis rattachez un client.
        </p>
      ) : (
        <ul className="grid gap-4">
          {projects.map((project) => (
            <li key={project.id} className="rounded-3xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl">{project.name}</h2>
                  <p className="mt-1 text-sm text-muted">{project.slug}</p>
                </div>
                <ConfirmSubmit
                  action={deleteProject}
                  message={`Supprimer le projet ${project.name} ?`}
                  label="Supprimer"
                  hidden={{ projectId: project.id }}
                  className="h-8 rounded-full px-3 text-sm text-clay hover:bg-paper"
                />
              </div>
              <p className="mt-4 text-sm">
                <a className="text-moss underline decoration-moss/40 underline-offset-4" href={`/preview/${project.slug}`}>
                  /preview/{project.slug}
                </a>
              </p>
              <p className="mt-2 text-sm text-muted">
                {project.upstreamUrl ? project.upstreamUrl : "Conteneur pas encore relié."}
              </p>
              <MembershipControls
                projectId={project.id}
                members={project.members}
                clients={clients.map((client) => ({ id: client.id, name: client.name }))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
