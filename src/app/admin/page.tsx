import type { Metadata } from "next";
import { Suspense } from "react";

import { deleteProject } from "@/app/actions/projects";
import { Mascot } from "@/components/brand";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { CreateProjectForm } from "@/components/create-project-form";
import { MembershipControls } from "@/components/membership-controls";
import { PageLoader } from "@/components/page-loader";
import { ProjectDeployPanel } from "@/components/project-deploy-panel";
import { ProjectRow } from "@/components/project-row";
import { getCurrentUser } from "@/lib/auth";
import { listClients, listProjectsWithMembers } from "@/lib/data";

export const metadata: Metadata = {
  title: "Projets",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export default function AdminPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  return (
    <Suspense fallback={<PageLoader label="Projets" />}>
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
  const online = projects.filter((project) => project.deployStatus === "online").length;

  const stats = [
    { value: projects.length, label: "projets", style: "bg-ink text-white" },
    { value: online, label: "en ligne", style: "bg-lime text-ink" },
    { value: clients.length, label: "clients", style: "border border-line bg-white text-ink" },
  ];

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
        <div className="animate-rise motion-reduce:animate-none">
          <h1 className="display text-[84px] sm:text-[132px]">
            Les <span className="display-accent">projets</span>
          </h1>
        </div>

        <dl className="flex gap-3 pb-3">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`animate-pop min-w-[104px] rounded-3xl px-5 py-4 motion-reduce:animate-none ${stat.style}`}
              style={{ animationDelay: `${200 + index * 110}ms` }}
            >
              <dd className="display text-[48px] leading-[0.9]">{pad(stat.value)}</dd>
              <dt className="mt-1 text-[11px] font-semibold tracking-[0.14em] uppercase">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <p
        className="animate-rise mt-6 max-w-xl text-sm leading-6 text-muted motion-reduce:animate-none"
        style={{ animationDelay: "120ms" }}
      >
        Un client ne voit que les projets en ligne qui lui sont attribués. Créer un projet lance le
        déploiement Dokploy : suivez les logs ici, et relancez si ça échoue.
      </p>

      {erreur === "dokploy" ? (
        <p className="notice-error mt-6" role="alert">
          Dokploy n’a pas pu supprimer l’application. Le projet est toujours là.
        </p>
      ) : null}

      <section
        className="animate-rise mt-12 pt-10 motion-reduce:animate-none"
        style={{ animationDelay: "200ms" }}
      >
        <CreateProjectForm />
      </section>

      <section className="mt-16" aria-label="Liste des projets">
        {projects.length === 0 ? (
          <div className="card animate-rise flex flex-col items-center gap-4 border-dashed px-6 py-16 text-center motion-reduce:animate-none">
            <Mascot variant="verte" width={200} />
            <p className="max-w-sm text-sm text-muted">Aucun projet. Créez-en un, puis rattachez un client.</p>
          </div>
        ) : (
          <ul className="border-b border-ink/15">
            {projects.map((project, index) => (
              <ProjectRow
                key={project.id}
                index={index}
                name={project.name}
                slug={project.slug}
                deployStatus={project.deployStatus}
                members={project.members}
              >
                <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
                  <div>
                    <dl className="grid gap-3 rounded-3xl bg-mist p-5 text-sm">
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <dt className="w-20 shrink-0 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                          Preview
                        </dt>
                        <dd className="min-w-0 font-medium">/preview/{project.slug}</dd>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <dt className="w-20 shrink-0 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                          Domaine
                        </dt>
                        <dd className="min-w-0 break-all font-medium">
                          {project.previewHost ? `/${project.slug}` : "Pas encore créé."}
                          {project.previewHost ? (
                            <span className="mt-1 block text-xs font-normal text-muted">{project.previewHost}</span>
                          ) : null}
                        </dd>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <dt className="w-20 shrink-0 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                          Source
                        </dt>
                        <dd className="min-w-0 break-all text-muted">
                          {project.upstreamUrl ? project.upstreamUrl : "Conteneur pas encore relié."}
                        </dd>
                      </div>
                    </dl>

                    <ProjectDeployPanel
                      projectId={project.id}
                      initialStatus={project.deployStatus}
                      initialError={project.deployError}
                      githubOwner={project.githubOwner}
                      githubRepo={project.githubRepo}
                      githubBranch={project.githubBranch}
                    />

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {project.deployStatus === "online" ? (
                        <a className="btn btn-primary" href={`/preview/${project.slug}`}>
                          Ouvrir la preview
                          <span aria-hidden>↗</span>
                        </a>
                      ) : (
                        <span className="btn pointer-events-none opacity-45">Preview indisponible</span>
                      )}
                      <ConfirmSubmit
                        action={deleteProject}
                        message={`Supprimer le projet ${project.name} ?`}
                        label="Supprimer le projet"
                        hidden={{ projectId: project.id }}
                        className="btn btn-danger"
                      />
                    </div>
                  </div>

                  <MembershipControls
                    projectId={project.id}
                    members={project.members}
                    clients={clients.map((client) => ({ id: client.id, name: client.name }))}
                  />
                </div>
              </ProjectRow>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
