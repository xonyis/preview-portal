import type { Metadata } from "next";
import { Suspense } from "react";

import { Blob, Mascot } from "@/components/brand";
import { PageLoader } from "@/components/page-loader";
import { getCurrentUser } from "@/lib/auth";
import { listVisibleProjects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Mes projets",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

// Une couleur par carte, dans l'ordre : fond, couleur de la fleur, ombre dure au survol.
const themes = [
  { card: "bg-pink text-ink", blob: "text-white/55", shadow: "hover:shadow-[8px_8px_0_0_#1a1a1a]" },
  { card: "bg-lime text-ink", blob: "text-white/60", shadow: "hover:shadow-[8px_8px_0_0_#1a1a1a]" },
  { card: "bg-ink text-white", blob: "text-pink", shadow: "hover:shadow-[8px_8px_0_0_#fa87fa]" },
  { card: "border border-line bg-white text-ink", blob: "text-lime", shadow: "hover:shadow-[8px_8px_0_0_#1a1a1a]" },
];

const steps = [
  { title: "Ouvrez", text: "Choisissez un projet : la preview s’affiche comme le site en ligne." },
  { title: "Commentez", text: "Le bouton « Commenter » est en bas de l’écran, sur la preview." },
  { title: "Pointez", text: "Cliquez une section ou un bouton, puis écrivez votre remarque." },
];

export default function EspacePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <EspaceContent />
    </Suspense>
  );
}

async function EspaceContent() {
  const user = await getCurrentUser();
  if (user.role !== "CLIENT") {
    return null;
  }

  const projects = await listVisibleProjects(user);
  const online = projects.filter((project) => project.deployStatus === "online").length;
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
        <div className="animate-rise min-w-0 motion-reduce:animate-none">
          <h1 className="display text-[72px] break-words sm:text-[120px]">
            Bonjour <span className="display-accent">{firstName}</span>
          </h1>
        </div>

        <dl className="flex gap-3 pb-3">
          <div
            className="animate-pop min-w-[104px] rounded-3xl bg-ink px-5 py-4 text-white motion-reduce:animate-none"
            style={{ animationDelay: "200ms" }}
          >
            <dd className="display text-[48px] leading-[0.9]">{pad(projects.length)}</dd>
            <dt className="mt-1 text-[11px] font-semibold tracking-[0.14em] uppercase">
              {projects.length > 1 ? "projets" : "projet"}
            </dt>
          </div>
          <div
            className="animate-pop min-w-[104px] rounded-3xl bg-lime px-5 py-4 text-ink motion-reduce:animate-none"
            style={{ animationDelay: "310ms" }}
          >
            <dd className="display text-[48px] leading-[0.9]">{pad(online)}</dd>
            <dt className="mt-1 text-[11px] font-semibold tracking-[0.14em] uppercase">en ligne</dt>
          </div>
        </dl>
      </section>

      <p
        className="animate-rise mt-6 max-w-xl text-sm leading-6 text-muted motion-reduce:animate-none"
        style={{ animationDelay: "120ms" }}
      >
        Voici les projets que nous avons ouverts pour vous. Choisissez-en un pour voir sa preview et
        nous laisser vos retours directement dessus.
      </p>

      <section className="mt-12" aria-label="Mes projets">
        {projects.length === 0 ? (
          <div className="card animate-rise flex flex-col items-center gap-4 border-dashed px-6 py-16 text-center motion-reduce:animate-none">
            <Mascot variant="verte" width={200} />
            <p className="max-w-sm text-sm text-muted">Aucun projet ne vous est attribué pour le moment.</p>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {projects.map((project, index) => {
              const theme = themes[index % themes.length];
              const isOnline = project.deployStatus === "online";
              const className = `group relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-[32px] p-7 transition duration-300 ease-out sm:p-9 ${theme.card} ${
                isOnline ? `hover:-translate-x-1 hover:-translate-y-1 ${theme.shadow}` : ""
              }`;

              const content = (
                <>
                  <Blob
                    className={`animate-spin-slow pointer-events-none absolute -top-20 -right-20 size-64 transition duration-500 motion-reduce:animate-none ${theme.blob} ${
                      isOnline ? "group-hover:scale-110" : ""
                    }`}
                  />

                  <div className="relative flex items-center justify-between gap-3">
                    <span className="display text-[36px] opacity-70">{pad(index + 1)}</span>
                    {isOnline ? (
                      <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-ink uppercase">
                        En ligne
                      </span>
                    ) : (
                      <span className="rounded-full border border-dashed border-ink/40 bg-white px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-ink uppercase">
                        En préparation
                      </span>
                    )}
                  </div>

                  <h2 className="display relative mt-10 text-[64px] break-words sm:text-[84px]">{project.name}</h2>

                  <div className="relative mt-8 flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold tracking-[0.14em] uppercase">
                      {isOnline ? "Ouvrir la preview" : "Bientôt disponible"}
                    </span>
                    {isOnline ? (
                      <span
                        aria-hidden
                        className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-current transition duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-45 group-hover:border-ink group-hover:bg-white group-hover:text-ink"
                      >
                        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </span>
                    ) : null}
                  </div>
                </>
              );

              return (
                <li
                  key={project.id}
                  className="animate-rise motion-reduce:animate-none"
                  style={{ animationDelay: `${220 + index * 100}ms` }}
                >
                  {isOnline ? (
                    <a href={`/preview/${project.slug}/`} className={className} aria-label={`Ouvrir la preview de ${project.name}`}>
                      {content}
                    </a>
                  ) : (
                    <div className={className}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {projects.length > 0 ? (
        <section
          className="animate-rise mt-20 motion-reduce:animate-none"
          style={{ animationDelay: `${300 + projects.length * 100}ms` }}
          aria-label="Comment laisser un retour"
        >
          <div className="max-w-2xl">
            <h2 className="display text-[56px] sm:text-[80px]">
              Commenter en <span className="display-accent">3 gestes</span>
            </h2>
            <p className="mt-4 text-[15px] leading-7 text-muted">
              Pas de mail, pas de PDF : vous annotez le site comme s’il était déjà en ligne.
            </p>
          </div>

          <ol className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className={`relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-[28px] border-2 border-ink p-6 shadow-[4px_4px_0_0_#1a1a1a] sm:p-7 ${
                  ["bg-pink", "bg-lime", "bg-white"][index]
                }`}
              >
                <span className="display text-[64px] leading-none opacity-90">{pad(index + 1)}</span>
                <div>
                  <h3 className="display text-[32px] leading-[0.95] sm:text-[36px]">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ink/70">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
