import { SESSION_COOKIE } from "@/lib/constants";
import { publicRequestUrl } from "@/lib/portal-url";

const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const UPSTREAM_TIMEOUT_MS = 6_000;
/** Aligné avec DOKPLOY_UPSTREAM_PREFIX (dokploy.ts) */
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

function stripUpstreamPrefix(pathname: string) {
  if (pathname === UPSTREAM_PATH_PREFIX || pathname === `${UPSTREAM_PATH_PREFIX}/`) {
    return "/";
  }
  if (pathname.startsWith(`${UPSTREAM_PATH_PREFIX}/`)) {
    const segs = pathname.slice(UPSTREAM_PATH_PREFIX.length).split("/").filter(Boolean);
    // /_u/{slug} → /  ;  /_u/{slug}/foo → /foo
    return segs.length <= 1 ? "/" : `/${segs.slice(1).join("/")}`;
  }
  return pathname;
}

function rewriteLocation(location: string, upstream: URL, prefix: string, requestUrl: URL) {
  if (location.startsWith("/") && !location.startsWith("//")) {
    const path = stripUpstreamPrefix(location);
    return path === "/" ? `${prefix}/` : `${prefix}${path}`;
  }

  try {
    const target = new URL(location, upstream);
    if (target.origin === upstream.origin || target.origin === requestUrl.origin) {
      const path = stripUpstreamPrefix(target.pathname);
      const suffix = path === "/" ? "/" : path;
      return `${requestUrl.origin}${prefix}${suffix === "/" ? "/" : suffix}${target.search}${target.hash}`;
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
  const absolute = new RegExp(
    `(\\s(?:href|src|action|poster)\\s*=\\s*)(["'])\\/(?!\\/|preview\\/|${escapedSlug}\\/|_u\\/|momp\\/|brand\\/|api\\/|_next\\/)`,
    "gi",
  );
  // Tout script qui force un slash final via location.replace (BATISO) → boucle.
  const withoutSlashHack = html.replace(
    /<script\b[^>]*>[\s\S]*?location\.(?:pathname|replace)[\s\S]*?<\/script>/gi,
    (block) => {
      const forcesSlash =
        block.includes("endsWith") &&
        block.includes("location.replace") &&
        (block.includes('+"/"') || block.includes("+'/'") || block.includes('+"/"+') || block.includes("+'/'+"));
      return forcesSlash ? "" : block;
    },
  );
  return withoutSlashHack
    .replace(absolute, `$1$2${prefix}/`)
    .replace(
      /(\s(?:href|src|action|poster)\s*=\s*)(["'])(?![a-z][a-z0-9+.-]*:|\/\/|\/|#)/gi,
      `$1$2${prefix}/`,
    );
}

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

function looksLikePortalHtml(res: Response, html?: string) {
  const powered = (res.headers.get("x-powered-by") ?? "").toLowerCase();
  if (powered.includes("next")) {
    return true;
  }
  if (html && (html.includes("x-nextjs") || html.includes("__NEXT_DATA__") || html.includes("Preview Sofyis"))) {
    return true;
  }
  return false;
}

function buildUpstreamCandidates(input: {
  upstreamUrl: string;
  requestUrl: URL;
  slug: string;
  suffix: string;
}) {
  const { upstreamUrl, requestUrl, slug, suffix } = input;
  const candidates: URL[] = [];

  // 1) Path Traefik /_u/{slug}/ — celui qui marche pour BATISO en public
  const viaTraefik = new URL(requestUrl.origin);
  viaTraefik.pathname = suffix
    ? `${UPSTREAM_PATH_PREFIX}/${encodeURIComponent(slug)}/${suffix}`
    : `${UPSTREAM_PATH_PREFIX}/${encodeURIComponent(slug)}/`;
  viaTraefik.search = requestUrl.search;
  candidates.push(viaTraefik);

  // 2) upstreamUrl en DB (souvent http://appName:80 ou déjà /_u/…)
  try {
    const stored = new URL(upstreamUrl);
    const basePath = stored.pathname.replace(/\/$/, "");
    stored.pathname = suffix ? `${basePath}/${suffix}` : basePath || "/";
    if (!suffix && !stored.pathname.endsWith("/")) {
      // index static : slash final aide nginx
      stored.pathname = `${stored.pathname}/`;
    }
    stored.search = requestUrl.search;
    if (!candidates.some((c) => c.href === stored.href)) {
      candidates.push(stored);
    }
    // Variante autre port si docker
    if (stored.protocol === "http:" && (stored.port === "80" || stored.port === "3000" || !stored.port)) {
      const alt = new URL(stored);
      alt.port = stored.port === "3000" ? "80" : "3000";
      candidates.push(alt);
    }
  } catch {
    // ignore
  }

  return candidates;
}

export async function proxyPreview(request: Request, slug: string, path: string[] | undefined, upstreamUrl: string) {
  const requestUrl = publicRequestUrl(request);
  const prefix = projectMountPath(slug, request, requestUrl);
  const segments = (path ?? []).filter((segment) => segment.length > 0);
  const suffix = segments.map((segment) => encodeURIComponent(segment)).join("/");

  const baseHeaders = new Headers(request.headers);
  for (const name of HOP_BY_HOP) {
    baseHeaders.delete(name);
  }
  baseHeaders.set("x-forwarded-host", requestUrl.host);
  baseHeaders.set("x-forwarded-prefix", prefix);
  const cookie = baseHeaders.get("cookie");
  if (cookie) {
    const kept = cookie
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part.length > 0 && !part.startsWith(`${SESSION_COOKIE}=`));
    if (kept.length === 0) {
      baseHeaders.delete("cookie");
    } else {
      baseHeaders.set("cookie", kept.join("; "));
    }
  }

  const candidates = buildUpstreamCandidates({ upstreamUrl, requestUrl, slug, suffix });

  let upstreamResponse: Response | null = null;
  let chosenUpstream: URL | null = null;

  for (const candidate of candidates) {
    const headers = new Headers(baseHeaders);
    headers.set("host", candidate.host);
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
      init.duplex = "half";
    }

    try {
      const response = await fetch(candidate, init);
      // Réponse Next (hairpin raté) → essayer le suivant
      if (looksLikePortalHtml(response)) {
        continue;
      }
      // 404 Traefik/nginx parfois si path faux
      if (response.status === 404) {
        continue;
      }
      upstreamResponse = response;
      chosenUpstream = candidate;
      break;
    } catch {
      continue;
    }
  }

  if (!upstreamResponse || !chosenUpstream) {
    return upstreamErrorPage(
      "Le conteneur du projet ne répond pas via /_u/{slug}. Vérifiez Domains Dokploy (/_u/…), puis Rafraîchir.",
    );
  }

  const responseHeaders = new Headers(upstreamResponse.headers);
  for (const name of HOP_BY_HOP) {
    responseHeaders.delete(name);
  }
  responseHeaders.delete("content-length");

  const location = responseHeaders.get("location");
  if (location) {
    responseHeaders.set("location", rewriteLocation(location, chosenUpstream, prefix, requestUrl));
  }
  rewriteSetCookies(responseHeaders, prefix);

  const contentType = responseHeaders.get("content-type") ?? "";
  if (contentType.includes("text/html") && request.method !== "HEAD") {
    responseHeaders.delete("content-security-policy");
    responseHeaders.delete("content-security-policy-report-only");
    const rawHtml = await upstreamResponse.text();
    if (looksLikePortalHtml(upstreamResponse, rawHtml) || rawHtml.trim().length < 20) {
      return upstreamErrorPage("Réponse upstream invalide. Recréez le domaine /_u/{slug} via Rafraîchir.");
    }
    const html = injectAnnotations(rewriteHtml(rawHtml, slug, prefix), slug, prefix);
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
