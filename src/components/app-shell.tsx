import { redirect } from "next/navigation";

import { logout } from "@/app/actions/auth";
import { AppNav } from "@/components/app-nav";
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
      <aside className="flex flex-col bg-ink text-paper md:w-64">
        <div className="px-5 pt-5 md:px-6 md:pt-7">
          <p className="text-[11px] font-medium tracking-[0.22em] text-[#c9d3c4] uppercase">
            {area === "admin" ? "Console" : "Espace client"}
          </p>
          <p className="font-display mt-1 text-2xl">Momp</p>
        </div>
        <AppNav area={area} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 md:px-8">
          <p className="min-w-0 truncate text-sm font-medium">
            {user.name}
            <span className="ml-2 font-normal text-muted">{user.email}</span>
          </p>
          <form action={logout}>
            <button
              type="submit"
              className="h-9 rounded-full border border-line bg-white px-3 text-sm hover:bg-paper"
            >
              Déconnexion
            </button>
          </form>
        </header>
        <main className="flex-1 px-5 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
