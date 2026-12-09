/** Origine publique derrière Traefik (évite http://0.0.0.0:3000). */
export function portalOrigin(request: Request) {
  const configured = (process.env.APP_URL ?? "").trim().replace(/\/$/, "");
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      /* fall through */
    }
  }

  const rawHost = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    ?.trim();
  const proto = (request.headers.get("x-forwarded-proto") ?? "https").split(",")[0]?.trim() || "https";

  if (
    rawHost &&
    !rawHost.startsWith("0.0.0.0") &&
    !rawHost.startsWith("127.0.0.1") &&
    rawHost !== "localhost" &&
    !rawHost.startsWith("localhost:")
  ) {
    return `${proto}://${rawHost}`;
  }

  return new URL(request.url).origin;
}

export function portalUrl(request: Request, path: string) {
  return new URL(path, portalOrigin(request));
}

/** URL de la requête avec l’origine publique (redirects, Location). */
export function publicRequestUrl(request: Request) {
  const current = new URL(request.url);
  return new URL(`${current.pathname}${current.search}${current.hash}`, portalOrigin(request));
}
