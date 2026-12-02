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
    <div className="mt-4">
      {members.length === 0 ? (
        <p className="text-sm text-muted">Aucun client n’a accès à ce projet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {members.map((member) => (
            <li key={member.userId} className="flex items-center gap-2 rounded-full bg-paper py-1 pr-1 pl-3 text-sm">
              <span>{member.name}</span>
              <ConfirmSubmit
                action={removeMembership}
                message={`Retirer l’accès de ${member.name} ?`}
                label="Retirer"
                hidden={{ projectId, userId: member.userId }}
                className="h-7 rounded-full px-2 text-xs text-clay hover:bg-white"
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
          <select
            id={`client-${projectId}`}
            name="userId"
            required
            defaultValue=""
            className="h-10 rounded-xl border border-line bg-white px-3 text-sm"
          >
            <option value="" disabled>
              Ajouter un client
            </option>
            {available.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={pending}
            className="h-10 rounded-full bg-ink px-4 text-sm font-medium text-paper disabled:opacity-70"
          >
            {pending ? "Ajout…" : "Ajouter"}
          </button>
          {state?.error ? (
            <p className="text-sm text-clay sm:col-span-2" role="alert">
              {state.error}
            </p>
          ) : null}
          {state?.ok ? (
            <p className="text-sm text-moss sm:col-span-2" role="status">
              {state.ok}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
