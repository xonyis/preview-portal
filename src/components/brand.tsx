import Image from "next/image";
import type { CSSProperties } from "react";

export function Logo({ className, width = 112 }: { className?: string; width?: number }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="Sofyis, creative web agency"
      width={width}
      height={Math.round((width * 255) / 400)}
      className={className}
      priority
    />
  );
}

export function Mascot({
  variant = "rose",
  className,
  width,
}: {
  variant?: "rose" | "verte" | "etoile" | "wordmark" | "yeux" | "mascotte-yeux" | "duo-verte" | "duo-rose";
  className?: string;
  width?: number;
}) {
  const assets = {
    rose: { src: "/brand/mascotte-rose.png", w: 678, h: 848, alt: "", animated: false },
    verte: { src: "/brand/mascotte-verte.png", w: 809, h: 535, alt: "", animated: false },
    etoile: { src: "/brand/etoile-rose.png", w: 485, h: 496, alt: "", animated: false },
    wordmark: { src: "/brand/wordmark.png", w: 686, h: 333, alt: "Sofyis", animated: false },
    // Les deux yeux du site (sticker), à glisser dans un titre.
    yeux: { src: "/brand/yeux.webp", w: 320, h: 209, alt: "", animated: false },
    // Mascotte rose du hero, animée (GIF).
    "mascotte-yeux": { src: "/brand/mascotte-yeux.gif", w: 709, h: 675, alt: "", animated: true },
    // Duo debout qui se regarde : la verte regarde à droite, la rose à gauche. Pieds collés au bas de l'image.
    "duo-verte": { src: "/brand/duo-verte.png", w: 712, h: 820, alt: "", animated: false },
    "duo-rose": { src: "/brand/duo-rose.png", w: 681, h: 853, alt: "", animated: false },
  }[variant];
  const finalWidth = width ?? 160;

  return (
    <Image
      src={assets.src}
      alt={assets.alt}
      width={finalWidth}
      height={Math.round((finalWidth * assets.h) / assets.w)}
      className={className}
      aria-hidden={assets.alt === "" ? true : undefined}
      unoptimized={assets.animated}
    />
  );
}

/** Fleur à huit pointes du site (boutons « Un projet », « On en parle »). Prend la couleur du texte. */
export function Blob({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 190 190"
      fill="currentColor"
      className={className}
      style={style}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M95 0C79.7848 0 67.45 12.3348 67.45 27.55V28.4886L66.7869 27.8245C56.0272 17.0658 38.5842 17.0658 27.8245 27.8245C17.0658 38.5833 17.0658 56.0272 27.8245 66.7869L28.4886 67.45H27.55C12.3348 67.45 0 79.7848 0 95C0 110.215 12.3348 122.55 27.55 122.55H28.4886L27.8245 123.213C17.0658 133.973 17.0658 151.416 27.8245 162.175C38.5833 172.934 56.0272 172.934 66.7869 162.175L67.45 161.511V162.45C67.45 177.665 79.7848 190 95 190C110.215 190 122.55 177.665 122.55 162.45V161.511L123.214 162.175C133.973 172.934 151.416 172.934 162.175 162.175C172.934 151.416 172.934 133.973 162.175 123.214L161.511 122.55H162.45C177.665 122.55 190 110.215 190 95C190 79.7848 177.665 67.45 162.45 67.45H161.511L162.175 66.7869C172.934 56.0272 172.934 38.5833 162.175 27.8245C151.416 17.0658 133.973 17.0658 123.214 27.8245L122.55 28.4886V27.55C122.55 12.3348 110.215 0 95 0Z" />
    </svg>
  );
}

/**
 * Bandeau rose défilant du site : une phrase en Thunder blanc, suivie d'une fleur blanche
 * qui tourne avec un petit texte rose. Rayures fines dessous. Un bouton vert peut déborder dessus.
 */
export function Marquee({
  text,
  badge,
  cta,
}: {
  text: string;
  badge: [string, string];
  cta?: { label: string; href: string };
}) {
  // Quatre copies, on en fait défiler deux : la boucle reste continue même sur très grand écran.
  const copies = [0, 1, 2, 3];

  return (
    <div className="relative">
      <div className="overflow-hidden bg-pink pt-[30px]" role="presentation">
        <div className="animate-marquee flex w-max motion-reduce:animate-none">
          {copies.map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center gap-10 pr-10"
              aria-hidden={copy > 0 ? true : undefined}
            >
              <span className="display text-[70px] leading-none text-white md:text-[100px] lg:text-[140px]">
                {text}
              </span>
              <span className="relative -translate-y-[15px] grid size-[72px] shrink-0 place-items-center text-white md:size-[98px]">
                <Blob className="animate-spin-slow absolute inset-0 size-full motion-reduce:animate-none" />
                <span className="display relative text-center text-[18px] leading-[0.95] text-pink md:text-[24px]">
                  {badge[0]}
                  <br />
                  {badge[1]}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden className="bg-white">
        <div className="h-[8px] bg-pink" />
        <div className="h-[10px]" />
        <div className="h-[6px] bg-pink" />
        <div className="h-[7px]" />
        <div className="h-[4px] bg-pink" />
        <div className="h-[7px]" />
        <div className="h-[3px] bg-pink" />
        <div className="h-[7px]" />
        <div className="h-[2px] bg-pink" />
      </div>

      {cta ? (
        <a
          href={cta.href}
          className="group absolute -top-[84px] right-[6%] z-10 grid size-[150px] place-items-center text-lime md:-top-[92px] md:right-[26%] md:size-[190px]"
        >
          <Blob className="animate-spin-slow absolute inset-0 size-full motion-reduce:animate-none group-hover:[animation-play-state:paused]" />
          <span className="display relative flex flex-col items-center text-[24px] leading-[0.95] text-ink md:text-[30px]">
            <span aria-hidden className="mb-1 text-[16px] leading-none font-sans font-bold">
              ↗
            </span>
            {cta.label}
          </span>
        </a>
      ) : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  accent,
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  children?: React.ReactNode;
}) {
  return (
    <header>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-3 text-[56px] sm:text-[72px]">
        {title}
        {accent ? <span className="display-accent"> {accent}</span> : null}
      </h1>
      {children ? <p className="mt-4 max-w-xl text-sm leading-6 text-muted">{children}</p> : null}
    </header>
  );
}
