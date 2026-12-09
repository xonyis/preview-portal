"use client";

import { Mascot } from "@/components/brand";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card flex max-w-xl flex-col items-start gap-4 p-8">
      <Mascot variant="verte" width={140} />
      <h1 className="display text-5xl">La console est indisponible</h1>
      <p className="text-sm leading-6 text-muted">
        La base de données ne répond pas. Vérifiez qu’elle tourne, puis réessayez.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary mt-2">
        Réessayer
      </button>
    </div>
  );
}
