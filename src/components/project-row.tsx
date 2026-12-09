"use client";

import { ExpandableRow } from "@/components/expandable-row";

/** Une ligne de l'index des projets : statut + slug à droite, clients en pastilles. */
export function ProjectRow({
  index,
  name,
  slug,
  online,
  members,
  children,
}: {
  index: number;
  name: string;
  slug: string;
  online: boolean;
  members: { userId: string; name: string }[];
  children: React.ReactNode;
}) {
  return (
    <ExpandableRow
      index={index}
      name={name}
      meta={
        <>
          {online ? <span className="chip chip-lime">En ligne</span> : <span className="chip chip-pink">En attente</span>}
          <span className="text-xs text-muted">/{slug}</span>
        </>
      }
      bubbles={members.map((member) => ({ key: member.userId, label: member.name }))}
      emptyLabel="Aucun client"
      bubblesLabel={`${members.length} client(s)`}
    >
      {children}
    </ExpandableRow>
  );
}
