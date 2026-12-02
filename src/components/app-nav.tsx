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

export function AppNav({ area }: { area: "admin" | "espace" }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-2 overflow-x-auto px-4 py-4 md:flex-col md:px-3 md:py-6">
      {links[area].map((link) => {
        const actif = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={actif ? "page" : undefined}
            className={`rounded-full px-3 py-2 text-sm whitespace-nowrap ${
              actif ? "bg-white/10 text-paper" : "text-[#c9d3c4] hover:bg-white/5"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
