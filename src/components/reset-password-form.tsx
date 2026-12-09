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
    <form ref={formRef} action={action} className="grid gap-3">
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
        placeholder="Nouveau mot de passe (8 caractères min.)"
        className="input"
      />
      <button type="submit" disabled={pending} className="btn btn-primary h-12 justify-self-start">
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
      {state?.error ? (
        <p className="notice-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p className="notice-ok" role="status">
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}
