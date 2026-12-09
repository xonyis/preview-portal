import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { PageLoaderScreen } from "@/components/page-loader";

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoaderScreen />}>
      <AppShell area="espace">{children}</AppShell>
    </Suspense>
  );
}
