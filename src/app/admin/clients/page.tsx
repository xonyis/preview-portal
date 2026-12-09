import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Mascot } from "@/components/brand";
import { ClientRow } from "@/components/client-row";
import { CreateClientForm } from "@/components/create-client-form";
import { PageLoader } from "@/components/page-loader";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { getCurrentUser } from "@/lib/auth";
import { listClients, listVisibleProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Clients",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<PageLoader label="Clients" />}>
      <ClientsContent />
    </Suspense>
  );
}

async function ClientsContent() {
  const user = await getCurrentUser();
  if (user.role !== "OWNER") {
    return null;
  }

  const [clients, projects] = await Promise.all([listClients(), listVisibleProjects(user)]);
  const withAccess = clients.filter((client) => client.projects.length > 0).length;

  const stats = [
    { value: clients.length, label: "clients", style: "bg-ink text-white" },
    { value: withAccess, label: "avec accès", style: "bg-lime text-ink" },
    { value: projects.length, label: "projets", style: "border border-line bg-white text-ink" },
  ];

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
        <div className="animate-rise motion-reduce:animate-none">
          <h1 className="display text-[84px] sm:text-[132px]">
            Les <span className="display-accent">clients</span>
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
        Cochez uniquement les projets que cette personne doit voir. Elle se connecte avec son e-mail
        et le mot de passe que vous lui transmettez.
      </p>

      <section
        className="animate-rise mt-12 pt-10 motion-reduce:animate-none"
        style={{ animationDelay: "200ms" }}
      >
        <CreateClientForm projects={projects.map((project) => ({ id: project.id, name: project.name }))} />
      </section>

      <section className="mt-16" aria-label="Liste des clients">
        {clients.length === 0 ? (
          <div className="card animate-rise flex flex-col items-center gap-4 border-dashed px-6 py-16 text-center motion-reduce:animate-none">
            <Mascot variant="verte" width={200} />
            <p className="max-w-sm text-sm text-muted">Aucun client. Créez le premier avec le formulaire ci-dessus.</p>
          </div>
        ) : (
          <ul className="border-b border-ink/15">
            {clients.map((client, index) => (
              <ClientRow
                key={client.id}
                index={index}
                name={client.name}
                email={client.email}
                projects={client.projects.map((project) => ({ id: project.id, name: project.name }))}
              >
                <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
                  <div>
                    <dl className="grid gap-4 rounded-3xl bg-mist p-5 text-sm">
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <dt className="w-20 shrink-0 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                          E-mail
                        </dt>
                        <dd className="min-w-0 font-medium break-all">{client.email}</dd>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
                        <dt className="w-20 shrink-0 text-xs font-semibold tracking-[0.14em] text-muted uppercase">
                          Projets
                        </dt>
                        <dd className="flex min-w-0 flex-1 flex-wrap gap-2">
                          {client.projects.length === 0 ? (
                            <span className="chip">Aucun projet attribué</span>
                          ) : (
                            client.projects.map((project) => (
                              <span key={project.id} className="chip chip-lime">
                                {project.name}
                              </span>
                            ))
                          )}
                        </dd>
                      </div>
                    </dl>
                    <Link href="/admin" className="btn btn-ghost mt-5">
                      Gérer ses accès
                      <span aria-hidden>→</span>
                    </Link>
                  </div>

                  <div>
                    <h3 className="display text-[40px]">
                      Nouveau <span className="display-accent">mot de passe</span>
                    </h3>
                    <p className="hint mb-4">À transmettre au client. Il remplace l’ancien immédiatement.</p>
                    <ResetPasswordForm userId={client.id} />
                  </div>
                </div>
              </ClientRow>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
