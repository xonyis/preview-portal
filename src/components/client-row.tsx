"use client";

import { ExpandableRow } from "@/components/expandable-row";

/** Une ligne de l'index des clients : e-mail + nombre de projets à droite, projets en pastilles. */
export function ClientRow({
  index,
  name,
  email,
  projects,
  children,
}: {
  index: number;
  name: string;
  email: string;
  projects: { id: string; name: string }[];
  children: React.ReactNode;
}) {
  return (
    <ExpandableRow
      index={index}
      name={name}
      meta={
        <>
          <span className={`chip ${projects.length > 0 ? "chip-lime" : ""}`}>
            {projects.length === 0
              ? "Aucun projet"
              : `${projects.length} projet${projects.length > 1 ? "s" : ""}`}
          </span>
          <span className="max-w-[220px] truncate text-xs text-muted">{email}</span>
        </>
      }
      bubbles={projects.map((project) => ({ key: project.id, label: project.name }))}
      emptyLabel="Aucun projet"
      bubblesLabel={`${projects.length} projet(s)`}
    >
      {children}
    </ExpandableRow>
  );
}
