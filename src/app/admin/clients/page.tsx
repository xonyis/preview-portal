import type { Metadata } from "next";
import { Suspense } from "react";

import { CreateClientForm } from "@/components/create-client-form";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { getCurrentUser } from "@/lib/auth";
import { listClients, listVisibleProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Clients",
};

export default function ClientsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Chargement…</p>}>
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

  return (
    <div className="grid gap-8 xl:grid-cols-[360px_1fr]">
      <div>
        <p className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase">Console</p>
        <h1 className="font-display mt-2 text-4xl font-medium tracking-tight">Clients</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Cochez uniquement les projets que cette personne doit voir.
        </p>
        <div className="mt-6">
          <CreateClientForm projects={projects.map((project) => ({ id: project.id, name: project.name }))} />
        </div>
      </div>

      {clients.length === 0 ? (
        <p className="self-start rounded-3xl border border-dashed border-line px-5 py-8 text-sm text-muted">
          Aucun client.
        </p>
      ) : (
        <ul className="grid gap-4">
          {clients.map((client) => (
            <li key={client.id} className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-display text-2xl">{client.name}</h2>
              <p className="mt-1 text-sm text-muted">{client.email}</p>
              <p className="mt-4 text-sm">
                {client.projects.length === 0
                  ? "Aucun projet attribué."
                  : client.projects.map((project) => project.name).join(", ")}
              </p>
              <ResetPasswordForm userId={client.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
