import type { Metadata } from "next";
import Image from "next/image";

import { Blob } from "@/components/brand";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Connexion",
};

/**
 * Inspiré de sofyis.com/contact : gros titre + sticker yeux.
 * Gardé : formulaire, « Espace client », 2 gros blobs. Pas de tag, logo, petits blobs.
 */
export default function LoginPage() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-white">
      {/* Deux gros blobs seulement */}
      <span
        aria-hidden
        className="animate-rise pointer-events-none absolute -top-24 -left-20 block size-64 motion-reduce:animate-none sm:size-[22rem]"
        style={{ animationDelay: "40ms" }}
      >
        <Blob className="animate-spin-slow size-full text-lime motion-reduce:animate-none" />
      </span>
      <span
        aria-hidden
        className="animate-rise pointer-events-none absolute -top-16 -right-28 block size-72 motion-reduce:animate-none sm:size-[26rem]"
        style={{ animationDelay: "140ms" }}
      >
        <Blob className="animate-spin-slow size-full text-pink/40 motion-reduce:animate-none" />
      </span>

      {/* Gros titre bas */}
      <span
        aria-hidden
        className="display animate-rise pointer-events-none absolute inset-x-0 bottom-0 z-0 translate-y-[18%] text-center text-[18vw] leading-[0.8] whitespace-nowrap text-pink select-none motion-reduce:animate-none"
        style={{ animationDelay: "480ms" }}
      >
        Espace client
      </span>

      <main className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-center px-6 pb-[15vw] pt-16 sm:px-10 sm:pt-20">
        <div
          className="animate-rise mx-auto w-full max-w-[920px] text-center motion-reduce:animate-none"
          style={{ animationDelay: "160ms" }}
        >
          <h1 className="display text-[48px] sm:text-[72px] lg:text-[96px]">
            Retrouvez{" "}
            <Image
              src="/brand/yeux.webp"
              alt=""
              width={160}
              height={105}
              aria-hidden
              className="mx-1 inline-block h-auto w-[72px] -translate-y-1 -rotate-[8deg] sm:mx-2 sm:w-[110px] sm:-translate-y-2 lg:w-[150px]"
              priority
            />{" "}
            vos previews
          </h1>
          <p className="mx-auto mt-5 max-w-[42ch] text-[15px] leading-7 text-muted">
            Même entrée pour l’équipe et les clients. Connectez-vous pour commenter directement sur le site.
          </p>
        </div>

        <div className="relative mx-auto mt-10 w-full max-w-[440px] sm:mt-12">
          <span
            aria-hidden
            className="animate-pop pointer-events-none absolute -top-5 -left-5 z-20 size-11 text-lime motion-reduce:animate-none sm:-top-6 sm:-left-6 sm:size-14"
            style={{ animationDelay: "360ms" }}
          >
            <Blob className="animate-spin-slow size-full motion-reduce:animate-none" />
          </span>
          <span
            aria-hidden
            className="animate-pop pointer-events-none absolute -right-5 -bottom-5 z-20 size-11 text-pink motion-reduce:animate-none sm:-right-6 sm:-bottom-6 sm:size-14"
            style={{ animationDelay: "440ms" }}
          >
            <Blob className="animate-spin-slow size-full motion-reduce:animate-none" />
          </span>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
