import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Sinon Next force /batiso/ → /batiso et boucle avec les sites qui forcent le slash (BATISO).
  skipTrailingSlashRedirect: true,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
