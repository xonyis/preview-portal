"use client";

import { useActionState, useEffect, useRef } from "react";

import { resetClientPassword, type ActionState } from "@/app/actions/clients";

export function ResetPasswordForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(resetClientPassword, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
      <input type="hidden" name="userId" value={userId} />
      <label className="sr-only" htmlFor={`password-${userId}`}>
        Nouveau mot de passe
      </label>
      <input
        id={`password-${userId}`}
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="Nouveau mot de passe"
        className="h-10 rounded-xl border border-line bg-white px-3 text-sm"
      />
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-full border border-line px-4 text-sm hover:bg-paper disabled:opacity-70"
      >
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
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
  );
}
