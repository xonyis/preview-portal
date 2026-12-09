"use client";

import { ExpandableRow } from "@/components/expandable-row";
import type { DeployStatus } from "@/lib/data";

/** Une ligne de l'index des projets : statut + slug à droite, clients en pastilles. */
export function ProjectRow({
  index,
  name,
  slug,
  deployStatus,
  members,
  children,
}: {
  index: number;
  name: string;
  slug: string;
  deployStatus: DeployStatus;
  members: { userId: string; name: string }[];
  children: React.ReactNode;
}) {
  const chip =
    deployStatus === "online" ? (
      <span className="chip chip-lime">En ligne</span>
    ) : deployStatus === "failed" ? (
      <span className="chip chip-pink">Échec</span>
    ) : (
      <span className="chip">Déploiement</span>
    );

  return (
    <ExpandableRow
      index={index}
      name={name}
      meta={
        <>
          {chip}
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
