import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="grid flex-1 place-items-center text-sm text-muted">Chargement…</p>}>
      <AppShell area="espace">{children}</AppShell>
    </Suspense>
  );
}
