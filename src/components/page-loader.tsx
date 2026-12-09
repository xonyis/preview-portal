import { Blob } from "@/components/brand";

/** Loader sticker Sofyis — gros, centré dans la zone de contenu. */
export function PageLoader({ label = "Un instant" }: { label?: string } = {}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[min(70vh,640px)] w-full flex-col items-center justify-center gap-6 text-ink"
    >
      <span className="relative grid size-28 place-items-center sm:size-32">
        <Blob className="animate-spin-slow absolute inset-0 size-full text-pink motion-reduce:animate-none" />
        <Blob
          className="absolute inset-[18%] size-[64%] text-lime motion-reduce:animate-none"
          style={{ animation: "spin 8s linear infinite reverse" }}
        />
      </span>
      <p className="display text-[44px] tracking-tight sm:text-[56px]">{label}</p>
      <span className="flex gap-2" aria-hidden>
        <span className="size-2.5 animate-pulse rounded-full bg-ink [animation-delay:0ms]" />
        <span className="size-2.5 animate-pulse rounded-full bg-ink [animation-delay:160ms]" />
        <span className="size-2.5 animate-pulse rounded-full bg-ink [animation-delay:320ms]" />
      </span>
    </div>
  );
}

/** Variante plein écran pour les layouts (auth shell). */
export function PageLoaderScreen({ label }: { label?: string } = {}) {
  return (
    <div className="grid min-h-full flex-1 place-items-center bg-background">
      <PageLoader label={label} />
    </div>
  );
}
