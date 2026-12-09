"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";

import { login, type LoginState } from "@/app/actions/auth";

const field =
  "h-12 w-full rounded-lg border-0 border-b-2 border-ink/15 bg-transparent px-2 py-3 text-[16px] text-ink outline-none transition-[border-color,background-color] placeholder:text-muted/50 focus:border-pink focus:bg-white focus:outline-none focus:ring-0 focus:shadow-none disabled:opacity-60";

export function LoginForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  const [visible, setVisible] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [errorTick, setErrorTick] = useState(0);
  const [success, setSuccess] = useState(false);
  const navigated = useRef(false);
  const entered = useRef(false);

  useEffect(() => {
    if (!state || !("error" in state) || !state.error) return;
    setSuccess(false);
    setRefusing(false);
    setErrorTick((tick) => tick + 1);
    const frame = window.requestAnimationFrame(() => setRefusing(true));
    return () => window.cancelAnimationFrame(frame);
  }, [state]);

  useEffect(() => {
    if (!state || !("ok" in state) || !state.ok || navigated.current) return;
    setSuccess(true);
    setRefusing(false);
    const timer = window.setTimeout(() => {
      navigated.current = true;
      router.push(state.href);
      router.refresh();
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [state, router]);

  const refused = Boolean(state && "error" in state && state.error);
  const busy = pending || success;

  // Succès : le panneau entier devient lime (plus d’overlay → plus de bande blanche).
  if (success) {
    return (
      <div
        className="animate-success-burst flex min-h-[460px] flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-lime bg-lime px-7 py-9 shadow-[6px_6px_0_0_#c7fa47] motion-reduce:animate-none sm:min-h-[500px] sm:px-9"
        role="status"
        aria-live="polite"
      >
        <span className="grid size-16 place-items-center rounded-full border-2 border-ink bg-white shadow-[4px_4px_0_0_#1a1a1a]">
          <svg aria-hidden viewBox="0 0 24 24" className="size-8 text-ink" fill="none">
            <path
              d="M5 12.5 9.5 17 19 7"
              stroke="currentColor"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <p className="display text-[44px] text-ink sm:text-[52px]">C’est bon</p>
        <p className="text-sm font-medium text-ink/70">On t’emmène dans ton espace…</p>
      </div>
    );
  }

  // Entrée une seule fois — après un refus on ne rejoue pas animate-rise (sinon le form clignote).
  const firstPaint = !entered.current;
  if (firstPaint) entered.current = true;

  return (
    <div
      className={`relative rounded-[28px] border-2 border-ink bg-mist p-7 shadow-[6px_6px_0_0_#1a1a1a] motion-reduce:animate-none sm:p-9 ${
        refusing ? "animate-refuse" : firstPaint ? "animate-rise" : ""
      }`}
      style={firstPaint ? { animationDelay: "280ms" } : undefined}
      onAnimationEnd={(event) => {
        if (event.animationName === "refuse") setRefusing(false);
      }}
    >
      <form action={action} className="relative">
        <h2 className="display text-[42px] sm:text-[48px]">Connexion</h2>
        <p className="mt-1 text-sm text-muted">Même entrée pour l’équipe et les clients.</p>

        <label className="label mt-8" htmlFor="email">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="vous@exemple.fr"
          disabled={busy}
          className={field}
        />

        <label className="label mt-6" htmlFor="password">
          Mot de passe
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={busy}
            className={`${field} pr-12`}
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-pressed={visible}
            aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            disabled={busy}
            className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted transition duration-200 hover:bg-white hover:text-ink disabled:cursor-not-allowed"
          >
            {visible ? (
              <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3l18 18" strokeLinecap="round" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" strokeLinecap="round" />
                <path
                  d="M9.9 5.1A10.5 10.5 0 0 1 12 5c5 0 8.5 4.5 9.5 6-.4.6-1.2 1.7-2.5 2.9M6.1 6.1C4.2 7.5 3 9.2 2.5 11 3.5 12.5 7 17 12 17c1.2 0 2.3-.2 3.3-.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="2.5" />
              </svg>
            )}
          </button>
        </div>

        <p className="mt-3 text-right">
          <a
            href="mailto:contact@sofyis.com?subject=Mot%20de%20passe%20oubli%C3%A9%20%E2%80%94%20Espace%20client"
            className="text-[12px] text-muted underline-offset-2 transition hover:text-ink hover:underline"
          >
            Mot de passe oublié ?
          </a>
        </p>

        {refused ? (
          <p key={errorTick} className="animate-pop notice-error mt-5 motion-reduce:animate-none" role="alert">
            {state && "error" in state ? state.error : null}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className={`group relative mt-8 flex h-[68px] w-full items-center justify-center rounded-full border-2 px-8 transition duration-300 ease-out disabled:cursor-wait disabled:opacity-60 ${
            refused && !pending
              ? "border-danger bg-danger-soft text-danger hover:border-ink hover:bg-ink hover:text-white"
              : "border-ink bg-white text-ink shadow-[4px_4px_0_0_#fa87fa] hover:-translate-y-0.5 hover:bg-pink hover:shadow-[4px_4px_0_0_#1a1a1a]"
          }`}
        >
          {pending ? (
            <span className="display translate-y-[2px] text-[28px]">Vérification…</span>
          ) : (
            <>
              <span className="display translate-y-[2px] text-[28px] sm:text-[32px]">
                {refused ? "Réessayer" : "Se connecter"}
              </span>
              <span
                aria-hidden
                className="absolute right-6 text-base font-bold text-pink transition duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
              >
                {refused ? "→" : "↗"}
              </span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
