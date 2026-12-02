"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-md">
      <h1 className="font-display text-3xl">La console est indisponible</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        La base de données ne répond pas. Vérifiez qu’elle tourne, puis réessayez.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 h-10 rounded-full bg-ink px-4 text-sm font-medium text-paper"
      >
        Réessayer
      </button>
    </div>
  );
}
