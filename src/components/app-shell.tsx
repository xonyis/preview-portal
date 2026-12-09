import Link from "next/link";
import { redirect } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { AppNav } from "@/components/app-nav";
import { Logo } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth";

export async function AppShell({
  area,
  children,
}: {
  area: "admin" | "espace";
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (area === "admin" && user.role !== "OWNER") {
    redirect("/espace");
  }
  if (area === "espace" && user.role !== "CLIENT") {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background md:flex-row">
      {/* Sidebar claire : logo, liens texte, compte — sans pastilles géantes ni fond noir. */}
      <aside className="relative flex flex-col gap-6 border-b border-line bg-white px-5 py-5 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:gap-8 md:border-r md:border-b-0 md:px-6 md:py-8">
        <Link
          href={area === "admin" ? "/admin" : "/espace"}
          aria-label="Accueil"
          className="mx-auto inline-flex"
        >
          <Logo width={112} />
        </Link>

        <div className="mt-6 md:mt-14 md:flex-1">
          <AppNav area={area} />
        </div>

        <div className="flex items-center gap-3 border-t border-line pt-5 md:flex-col md:items-stretch md:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              aria-hidden
              className="display grid size-10 shrink-0 place-items-center rounded-full bg-lime text-[22px] leading-none"
            >
              <span className="translate-y-[1px]">{user.name.trim().charAt(0).toUpperCase()}</span>
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm leading-tight font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
          <form action={logout} className="shrink-0">
            <button type="submit" className="btn btn-ghost btn-sm md:w-full">
              Déconnexion
            </button>
          </form>
        </div>
      </aside>

      <main className="relative min-w-0 flex-1">
        <div className="relative mx-auto w-full max-w-[1120px] px-6 py-10 sm:px-10 md:px-12 md:py-14">
          {children}
        </div>
      </main>
    </div>
  );
}
