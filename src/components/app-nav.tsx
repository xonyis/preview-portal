"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = {
  admin: [
    { href: "/admin", label: "Projets" },
    { href: "/admin/clients", label: "Clients" },
  ],
  espace: [{ href: "/espace", label: "Mes projets" }],
};

/** Même style que le bouton « Se connecter » du login. */
export function AppNav({ area }: { area: "admin" | "espace" }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigation principale" className="flex flex-col gap-3">
      {links[area].map((link) => {
        const actif = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={actif ? "page" : undefined}
            className={`group relative flex h-[68px] w-full items-center justify-center rounded-full border-2 px-8 transition duration-300 ease-out ${
              actif
                ? "border-ink bg-pink text-ink shadow-[4px_4px_0_0_#1a1a1a]"
                : "border-ink bg-white text-ink shadow-[4px_4px_0_0_#fa87fa] hover:-translate-y-0.5 hover:bg-pink hover:shadow-[4px_4px_0_0_#1a1a1a]"
            }`}
          >
            <span className="display translate-y-[2px] text-[28px] md:text-[32px]">{link.label}</span>
            <span
              aria-hidden
              className={`absolute right-5 text-base font-bold transition duration-300 ${
                actif ? "text-ink" : "text-pink group-hover:text-ink"
              }`}
            >
              {actif ? "↗" : "→"}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
