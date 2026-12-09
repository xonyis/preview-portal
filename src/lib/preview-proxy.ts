import { SESSION_COOKIE } from "@/lib/constants";
import { publicRequestUrl } from "@/lib/portal-url";

const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const UPSTREAM_TIMEOUT_MS = 8_000;
/** Doit rester aligné avec DOKPLOY_UPSTREAM_PREFIX dans dokploy.ts */
const UPSTREAM_PATH_PREFIX = "/_u";

function upstreamErrorPage(message: string) {
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:2rem;font-family:system-ui,sans-serif;background:#f6f5f2;color:#1a1a1a"><main style="max-width:28rem;background:#fff;border-radius:24px;padding:2rem;border:1px solid #e5e5e5"><p style="margin:0 0 .5rem;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#6d6868">Preview Sofyis</p><h1 style="margin:0;font-size:1.5rem">Site injoignable</h1><p style="margin:1rem 0 0;line-height:1.55;color:#6d6868">${message}</p></main></body></html>`,
    { status: 502, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

/** Préfixe public du site proxifié (URL navigateur) : /batiso ou /preview/batiso */
export function projectMountPath(slug: string, request: Request, requestUrl: URL) {
  const root = `/${encodeURIComponent(slug)}`;
  const nested = `/preview/${encodeURIComponent(slug)}`;
  const raw = request.headers.get("x-public-pathname") ?? requestUrl.pathname;
  const publicPath = raw.length > 1 && raw.endsWith("/") ? raw.slice(0, -1) : raw;
  if (publicPath === nested || publicPath.startsWith(`${nested}/`)) {
    return nested;
  }
  if (publicPath === root || publicPath.startsWith(`${root}/`)) {
    return root;
  }
  if (requestUrl.pathname === nested || requestUrl.pathname.startsWith(`${nested}/`)) {
    return nested;
  }
  return root;
}

function rewriteLocation(location: string, upstream: URL, prefix: string, requestUrl: URL) {
  if (location.startsWith("/") && !location.startsWith("//")) {
    return `${prefix}${location}`;
  }

  try {
    const target = new URL(location, upstream);
    if (target.origin === upstream.origin) {
      return `${requestUrl.origin}${prefix}${target.pathname}${target.search}${target.hash}`;
    }
  } catch {
    return location;
  }

  return location;
}

function rewriteSetCookies(headers: Headers, prefix: string) {
  const cookies = headers.getSetCookie();
  if (cookies.length === 0) {
    return;
  }

  headers.delete("set-cookie");
  for (const cookie of cookies) {
    headers.append("set-cookie", `${cookie.replace(/;\s*path=[^;]*/i, "")}; Path=${prefix}`);
  }
}

function rewriteHtml(html: string, slug: string, prefix: string) {
  const escapedSlug = slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Ne jamais réécrire les assets du portail (/momp, /brand, /api, /_next…)
  const absolute = new RegExp(
    `(\\s(?:href|src|action|poster)\\s*=\\s*)(["'])\\/(?!\\/|preview\\/|${escapedSlug}\\/|momp\\/|brand\\/|api\\/|_next\\/)`,
    "gi",
  );
  // Scripts « force trailing slash » (BATISO) : boucle avec Next ( /slug/ ↔ /slug ).
  const withoutSlashHack = html.replace(
    /<script\b[^>]*>[\s\S]*?location\.pathname[\s\S]*?endsWith\(["']\/["']\)[\s\S]*?location\.replace\([\s\S]*?<\/script>/gi,
    "",
  );
  return withoutSlashHack
    .replace(absolute, `$1$2${prefix}/`)
    .replace(
      /(\s(?:href|src|action|poster)\s*=\s*)(["'])(?![a-z][a-z0-9+.-]*:|\/\/|\/|#)/gi,
      `$1$2${prefix}/`,
    );
}

/** Base URL = assets relatifs (css, img) OK même si l’URL n’a pas de slash final. */
function injectBaseHref(html: string, prefix: string) {
  const base = `<base href="${prefix}/">`;
  const cleaned = html.replace(/<base\b[^>]*>/gi, "");
  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head[^>]*>/i, (open) => `${open}${base}`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html[^>]*>/i, (open) => `${open}<head>${base}</head>`);
  }
  return `${base}${cleaned}`;
}

function injectAnnotations(html: string, slug: string, prefix: string) {
  if (!/<html[\s>]|<body[\s>]/i.test(html)) {
    return html;
  }

  const stripped = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']content-security-policy["'][^>]*>/gi, "");
  const withBase = injectBaseHref(stripped, prefix);
  const tag = `<script src="/momp/preview-annotations.js?slug=${encodeURIComponent(slug)}&prefix=${encodeURIComponent(prefix)}" defer></script>`;
  if (/<\/body>/i.test(withBase)) {
    return withBase.replace(/<\/body>/i, `${tag}</body>`);
  }
  return `${withBase}${tag}`;
}

export async function proxyPreview(request: Request, slug: string, path: string[] | undefined, upstreamUrl: string) {
  const upstream = new URL(upstreamUrl);
  const requestUrl = publicRequestUrl(request);
  const prefix = projectMountPath(slug, request, requestUrl);
  const segments = (path ?? []).filter((segment) => segment.length > 0);

  const suffix = segments.map((segment) => encodeURIComponent(segment)).join("/");
  const target = new URL(upstream);
  const basePath = upstream.pathname.replace(/\/$/, "");
  target.pathname = suffix ? `${basePath}/${suffix}` : basePath || "/";
  target.search = requestUrl.search;

  const headers = new Headers(request.headers);
  for (const name of HOP_BY_HOP) {
    headers.delete(name);
  }
  headers.set("host", upstream.host);
  headers.set("x-forwarded-host", requestUrl.host);
  headers.set("x-forwarded-prefix", prefix);
  const cookie = headers.get("cookie");
  if (cookie) {
    const kept = cookie
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part.length > 0 && !part.startsWith(`${SESSION_COOKIE}=`));
    if (kept.length === 0) {
      headers.delete("cookie");
    } else {
      headers.set("cookie", kept.join("; "));
    }
  }

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }

  const tryFetch = async (url: URL, requestInit: RequestInit & { duplex?: "half" }) => {
    const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
    return fetch(url, { ...requestInit, signal });
  };

  const viaTraefik = new URL(requestUrl.origin);
  viaTraefik.pathname = suffix
    ? `${UPSTREAM_PATH_PREFIX}/${encodeURIComponent(slug)}/${suffix}`
    : `${UPSTREAM_PATH_PREFIX}/${encodeURIComponent(slug)}/`;
  viaTraefik.search = requestUrl.search;

  const traefikInit: RequestInit & { duplex?: "half" } = {
    ...init,
    headers: (() => {
      const h = new Headers(init.headers);
      h.set("host", requestUrl.host);
      return h;
    })(),
  };

  // Préférer /_u/{slug} (Traefik) comme STARK quand le DNS Docker échoue ;
  // on essaie Docker d’abord (rapide en réseau interne), puis /_u/.
  let upstreamResponse: Response | null = null;
  try {
    upstreamResponse = await tryFetch(target, init);
  } catch {
    const fallbackPort = target.port === "3000" ? "80" : "3000";
    const altPort = new URL(target);
    altPort.port = fallbackPort;
    try {
      upstreamResponse = await tryFetch(altPort, init);
      target.port = fallbackPort;
    } catch {
      upstreamResponse = null;
    }
  }

  if (!upstreamResponse) {
    try {
      upstreamResponse = await tryFetch(viaTraefik, traefikInit);
    } catch {
      return upstreamErrorPage(
        "Le conteneur du projet ne répond pas. Vérifiez le déploiement Dokploy, puis cliquez Rafraîchir dans l’admin.",
      );
    }
  }

  const responseHeaders = new Headers(upstreamResponse.headers);
  for (const name of HOP_BY_HOP) {
    responseHeaders.delete(name);
  }
  responseHeaders.delete("content-length");

  const location = responseHeaders.get("location");
  if (location) {
    responseHeaders.set("location", rewriteLocation(location, upstream, prefix, requestUrl));
  }
  rewriteSetCookies(responseHeaders, prefix);

  const contentType = responseHeaders.get("content-type") ?? "";
  if (contentType.includes("text/html") && request.method !== "HEAD") {
    responseHeaders.delete("content-security-policy");
    responseHeaders.delete("content-security-policy-report-only");
    const html = injectAnnotations(rewriteHtml(await upstreamResponse.text(), slug, prefix), slug, prefix);
    return new Response(html, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });
}

export function previewNotReady(name: string) {
  const safeName = name.replace(/[&<>"]/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    return "&quot;";
  });

  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeName}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:2rem;box-sizing:border-box;background:#fa87fa;color:#1a1a1a;font-family:Inter,system-ui,sans-serif"><main style="max-width:30rem;background:#fff;border-radius:28px;padding:2.5rem;border:1px solid #eaebed"><p style="margin:0 0 .75rem;font-size:11px;font-weight:600;letter-spacing:.18em;text-transform:uppercase">Preview Sofyis</p><h1 style="margin:0;font-size:2.5rem;line-height:1;font-weight:800;letter-spacing:-.02em;text-transform:uppercase">${safeName}</h1><p style="margin:1rem 0 0;color:#6d6868;line-height:1.6">Ce projet n’est pas encore déployé. La preview s’ouvrira ici, depuis le portail.</p></main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
