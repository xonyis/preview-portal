import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";

import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Police des titres du site Sofyis (capitales condensées).
const display = localFont({
  src: [
    { path: "./fonts/Thunder-MediumLC.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Thunder-BoldLC.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-thunder",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Sofyis · Previews",
    template: "%s · Sofyis",
  },
  description: "Portail des previews Sofyis. Chaque client ne voit que ses projets.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-ink">{children}</body>
    </html>
  );
}
