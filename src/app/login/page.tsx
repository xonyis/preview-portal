import type { Metadata } from "next";

import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Connexion",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-full flex-1 lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-ink px-12 py-10 text-paper lg:flex">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#c9d3c4] uppercase">Console</p>
        <div>
          <h2 className="font-display max-w-sm text-5xl leading-tight font-medium">Vos projets, au bon compte.</h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-[#d5e4d8]">
            Le propriétaire voit tous les projets. Un client n’ouvre que ceux qui lui sont attribués.
          </p>
        </div>
        <p className="text-sm text-[#c9d3c4]">Momp</p>
      </section>
      <section className="flex items-center justify-center px-6 py-16">
        <LoginForm />
      </section>
    </main>
  );
}
