import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { PageLoaderScreen } from "@/components/page-loader";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoaderScreen />}>
      <AppShell area="admin">{children}</AppShell>
    </Suspense>
  );
}
