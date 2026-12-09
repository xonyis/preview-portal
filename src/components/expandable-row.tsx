"use client";

import { useId, useState } from "react";

const bubbleColors = ["bg-pink text-ink", "bg-lime text-ink", "bg-ink text-white"];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export type Bubble = { key: string; label: string };

/**
 * Une ligne d'index : numéro, nom géant en Thunder, pastilles, bouton « + ».
 * Le détail (passé en children, rendu côté serveur) s'ouvre et se ferme avec une transition
 * de hauteur : grid-template-rows 0fr -> 1fr.
 */
export function ExpandableRow({
  index,
  name,
  meta,
  bubbles,
  emptyLabel,
  bubblesLabel,
  children,
}: {
  index: number;
  name: string;
  /** Petit bloc aligné à droite du nom (visible dès xl). */
  meta?: React.ReactNode;
  bubbles: Bubble[];
  emptyLabel: string;
  bubblesLabel: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <li
      className="animate-rise border-t border-ink/15 motion-reduce:animate-none"
      style={{ animationDelay: `${300 + index * 90}ms` }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        data-open={open}
        onClick={() => setOpen((value) => !value)}
        className={`group/row flex w-full cursor-pointer items-center gap-4 px-2 py-6 text-left transition duration-300 sm:gap-8 sm:px-5 ${
          open ? "bg-mist" : "hover:bg-mist"
        }`}
      >
        <span className="display w-10 shrink-0 text-[28px] text-muted sm:w-14 sm:text-[36px]">
          {pad(index + 1)}
        </span>

        <span
          className={`display min-w-0 flex-1 truncate text-[48px] transition duration-500 ease-out group-hover/row:translate-x-2 sm:text-[64px] xl:text-[88px] ${
            open ? "translate-x-2" : ""
          }`}
        >
          {name}
        </span>

        {meta ? <span className="hidden shrink-0 flex-col items-end gap-2 xl:flex">{meta}</span> : null}

        <span className="hidden shrink-0 items-center -space-x-2 md:flex" aria-label={bubblesLabel}>
          {bubbles.slice(0, 3).map((bubble, i) => (
            <span
              key={bubble.key}
              title={bubble.label}
              className={`display grid size-11 place-items-center rounded-full border-2 border-white text-[22px] leading-none transition duration-300 group-hover/row:-translate-y-1 group-data-[open=true]/row:translate-x-1 group-data-[open=true]/row:translate-y-0 ${
                bubbleColors[i % bubbleColors.length]
              }`}
              style={{ transitionDelay: `${i * 50}ms` }}
            >
              <span className="translate-y-[1px]">{bubble.label.trim().charAt(0).toUpperCase()}</span>
            </span>
          ))}
          {bubbles.length > 3 ? (
            <span className="grid size-11 place-items-center rounded-full border-2 border-white bg-mist text-xs font-semibold">
              +{bubbles.length - 3}
            </span>
          ) : null}
          {bubbles.length === 0 ? (
            <span className="rounded-full border border-dashed border-ink/30 px-3 py-2 text-xs text-muted">
              {emptyLabel}
            </span>
          ) : null}
        </span>

        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-full border border-ink transition duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            open ? "rotate-45 bg-ink text-white" : "group-hover/row:rotate-90 group-hover/row:bg-ink group-hover/row:text-white"
          }`}
        >
          {/* Croix dessinée en SVG : parfaitement centrée, la rotation de 45° en fait un « × ». */}
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 4v16M4 12h16" />
          </svg>
        </span>
      </button>

      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`px-2 pt-4 pb-12 transition duration-500 ease-out motion-reduce:transition-none sm:px-5 ${
              open ? "translate-y-0" : "-translate-y-4"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </li>
  );
}
