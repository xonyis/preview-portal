"use client";

import { useActionState } from "react";

import { addMembership, removeMembership, type ActionState } from "@/app/actions/clients";
import { ConfirmSubmit } from "@/components/confirm-submit";

export function MembershipControls({
  projectId,
  members,
  clients,
}: {
  projectId: string;
  members: { userId: string; name: string }[];
  clients: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addMembership, undefined);
  const available = clients.filter((client) => !members.some((member) => member.userId === client.id));

  return (
    <div className="mt-6">
      <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Accès clients</p>
      {members.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Aucun client n’a accès à ce projet.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {members.map((member) => (
            <li
              key={member.userId}
              className="flex items-center gap-1 rounded-full bg-lime py-1 pr-1 pl-4 text-sm font-medium text-ink"
            >
              <span>{member.name}</span>
              <ConfirmSubmit
                action={removeMembership}
                message={`Retirer l’accès de ${member.name} ?`}
                label="Retirer"
                hidden={{ projectId, userId: member.userId }}
                className="btn btn-xs bg-white/70 text-ink hover:bg-ink hover:text-white"
              />
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 ? (
        <form action={action} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
          <input type="hidden" name="projectId" value={projectId} />
          <label className="sr-only" htmlFor={`client-${projectId}`}>
            Client à ajouter
          </label>
          <select id={`client-${projectId}`} name="userId" required defaultValue="" className="input">
            <option value="" disabled>
              Ajouter un client
            </option>
            {available.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <button type="submit" disabled={pending} className="btn btn-primary h-12">
            {pending ? "Ajout…" : "Ajouter"}
          </button>
          {state?.error ? (
            <p className="notice-error sm:col-span-2" role="alert">
              {state.error}
            </p>
          ) : null}
          {state?.ok ? (
            <p className="notice-ok sm:col-span-2" role="status">
              {state.ok}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
