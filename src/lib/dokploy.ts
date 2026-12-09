import "server-only";

type DokployConfig = {
  baseUrl: string;
  apiKey: string;
  environmentId: string;
  githubId?: string;
};

type CreatedApplication = {
  applicationId: string;
  upstreamUrl: string;
  previewHost: string | null;
  publicUrl: string | null;
};

type PreviewBase = {
  host: string;
  https: boolean;
  origin: string;
};

function dokployConfig(): DokployConfig | { error: string } {
  const baseUrl = (process.env.DOKPLOY_URL ?? "").trim().replace(/\/$/, "");
  const apiKey = (process.env.DOKPLOY_API_KEY ?? "").trim();
  const environmentId = (process.env.DOKPLOY_ENVIRONMENT_ID ?? "").trim();
  const githubId = (process.env.DOKPLOY_GITHUB_ID ?? "").trim();

  if (!baseUrl || !apiKey || !environmentId) {
    return {
      error: "Dokploy n’est pas configuré. Renseignez DOKPLOY_URL, DOKPLOY_API_KEY et DOKPLOY_ENVIRONMENT_ID.",
    };
  }

  try {
    const url = new URL(baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { error: "DOKPLOY_URL est invalide." };
    }
  } catch {
    return { error: "DOKPLOY_URL est invalide." };
  }

  return { baseUrl, apiKey, environmentId, ...(githubId ? { githubId } : {}) };
}

/** Hôte public du portail (APP_URL ou PREVIEW_BASE_HOST), ex. testpreview-….traefik.me */
function previewBase(): PreviewBase | null {
  const explicit = (process.env.PREVIEW_BASE_HOST ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  const appUrl = (process.env.APP_URL ?? "").trim();

  if (explicit) {
    if (explicit === "localhost" || explicit === "127.0.0.1") {
      return null;
    }
    const https = (process.env.APP_URL ?? "").startsWith("https://");
    return {
      host: explicit,
      https,
      origin: `${https ? "https" : "http"}://${explicit}`,
    };
  }

  if (!appUrl) {
    return null;
  }

  try {
    const url = new URL(appUrl);
    const host = url.hostname.toLowerCase();
    if (!host || host === "localhost" || host === "127.0.0.1") {
      return null;
    }
    return {
      host,
      https: url.protocol === "https:",
      origin: url.origin,
    };
  } catch {
    return null;
  }
}

function publicMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const scrubbed = raw
    .replace(/x-api-key[:\s=]+[^\s,]+/gi, "[redacted]")
    .replace(/(api[_-]?key|token|secret|password)[=:\s]+[^\s,]+/gi, "$1=[redacted]")
    .trim();
  if (!scrubbed) {
    return "Dokploy n’a pas pu créer l’application.";
  }
  const short = scrubbed.length > 280 ? `${scrubbed.slice(0, 277)}…` : scrubbed;
  return `Dokploy : ${short}`;
}

function readString(payload: unknown, key: string) {
  if (!payload || typeof payload !== "object" || !(key in payload)) {
    return null;
  }
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

async function dokploy(config: DokployConfig, path: string, body?: unknown, method = "POST", timeoutMs = 20_000) {
  const response = await fetch(`${config.baseUrl}/api/${path}`, {
    method,
    headers: {
      accept: "application/json",
      "x-api-key": config.apiKey,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const issues = payload && typeof payload === "object" && "issues" in payload ? (payload as { issues?: unknown }).issues : null;
    const detail = Array.isArray(issues)
      ? issues
          .map((issue) => {
            if (!issue || typeof issue !== "object") {
              return "";
            }
            const issuePath = Array.isArray((issue as { path?: unknown }).path)
              ? (issue as { path: Array<string | number> }).path.join(".")
              : "";
            const issueMessage = readString(issue, "message") ?? "";
            return [issuePath, issueMessage].filter(Boolean).join(" ");
          })
          .filter(Boolean)
          .join(", ")
      : "";
    const message = readString(payload, "message") ?? `Dokploy a répondu ${response.status}.`;
    throw new Error(detail ? `${path} : ${message} (${detail})` : `${path} : ${message}`);
  }

  return payload;
}

type GithubProviderRow = {
  githubId: string;
  name: string | null;
};

async function listGithubProviders(config: DokployConfig): Promise<GithubProviderRow[]> {
  for (const method of ["GET", "POST"] as const) {
    try {
      const payload = await dokploy(config, "github.githubProviders", method === "POST" ? {} : undefined, method);
      const list = Array.isArray(payload) ? payload : [];
      const rows: GithubProviderRow[] = [];
      for (const item of list) {
        if (!item || typeof item !== "object") {
          continue;
        }
        const id = readString(item, "githubId");
        if (!id) {
          continue;
        }
        const nested =
          "gitProvider" in item && item.gitProvider && typeof item.gitProvider === "object"
            ? (item.gitProvider as Record<string, unknown>)
            : null;
        const name = readString(item, "name") ?? (nested ? readString(nested, "name") : null);
        rows.push({ githubId: id, name });
      }
      if (rows.length > 0) {
        return rows;
      }
    } catch {
      continue;
    }
  }
  return [];
}

async function githubId(config: DokployConfig) {
  const providers = await listGithubProviders(config);
  if (providers.length === 0) {
    return null;
  }

  const wanted = config.githubId?.trim();
  if (wanted) {
    const byId = providers.find((provider) => provider.githubId === wanted);
    if (byId) {
      return byId.githubId;
    }
    const byName = providers.find(
      (provider) => provider.name && provider.name.toLowerCase() === wanted.toLowerCase(),
    );
    if (byName) {
      return byName.githubId;
    }
    throw new Error(
      `Provider GitHub « ${wanted} » introuvable. Utilisez le githubId (API github.githubProviders), pas le gitProviderId.`,
    );
  }

  return providers[0]?.githubId ?? null;
}

export type DokployBuildType = "static" | "nixpacks";

export async function createDokployApplication(input: {
  name: string;
  slug: string;
  owner: string;
  repository: string;
  branch: string;
  buildType?: DokployBuildType;
}): Promise<CreatedApplication | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  const slug = input.slug.trim().toLowerCase();
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { error: "Slug invalide pour le domaine Dokploy." };
  }

  // HTML / assets → static:80. Next.js / Node → nixpacks:3000.
  const buildType: DokployBuildType = input.buildType === "nixpacks" ? "nixpacks" : "static";
  const upstreamPort = buildType === "static" ? 80 : 3000;

  let applicationId: string | null = null;
  try {
    const providerId = await githubId(config);
    if (!providerId) {
      return { error: "Aucun compte GitHub n’est relié à Dokploy." };
    }

    const created = await dokploy(config, "application.create", {
      name: input.name,
      environmentId: config.environmentId,
      sourceType: "github",
    });
    applicationId = readString(created, "applicationId");
    const appName = readString(created, "appName");
    if (!applicationId || !appName || !/^[a-zA-Z0-9._-]+$/.test(appName)) {
      throw new Error("Réponse Dokploy incomplète.");
    }

    await dokploy(config, "application.saveGithubProvider", {
      applicationId,
      repository: input.repository,
      owner: input.owner,
      branch: input.branch,
      buildPath: "/",
      githubId: providerId,
      triggerType: "push",
      enableSubmodules: false,
    });
    await dokploy(config, "application.saveBuildType", {
      applicationId,
      buildType,
      dockerfile: buildType === "nixpacks" ? "Dockerfile" : null,
      dockerContextPath: null,
      dockerBuildStage: null,
      herokuVersion: null,
      railpackVersion: null,
    });

    // Ne jamais créer de domaine Dokploy sur l’hôte du portail (ex. espace.sofyis.com/{slug}) :
    // Traefik vole le path → boucles de slash, pas de proxy, pas de commentaires.
    // L’URL publique est servie par le portail en proxy vers le conteneur.
    const route = await ensurePortalSlugRoute({
      applicationId,
      slug,
      port: upstreamPort,
    });

    // Dokploy met le déploiement en file (mémoire) : on vérifie qu’un job apparaît, sinon on relance.
    await ensureDeploymentQueued(config, applicationId, input.name);

    const base = previewBase();
    // Upstream = /_u/{slug} (Traefik), pas le DNS Docker : fiable comme l’URL Dokploy qui marche.
    const upstreamUrl = base
      ? `${base.origin}${DOKPLOY_UPSTREAM_PREFIX}/${slug}`
      : `http://${appName}:${upstreamPort}`;
    return {
      applicationId,
      upstreamUrl,
      previewHost: !("error" in route) && !("skipped" in route) ? route.previewHost : base ? `${base.host}/${slug}` : null,
      publicUrl: !("error" in route) && !("skipped" in route) ? route.publicUrl : base ? `${base.origin}/${slug}` : null,
    };
  } catch (error) {
    if (applicationId) {
      await dokploy(config, "application.delete", { applicationId }).catch(() => undefined);
    }
    console.error(error instanceof Error ? error.message : "dokploy");
    return { error: publicMessage(error) };
  }
}

/** Path Traefik réservé : expose le conteneur sans voler /{slug} au portail. */
export const DOKPLOY_UPSTREAM_PREFIX = "/_u";

/**
 * URL publique = portail /{slug}.
 * - Supprime les domaines conflictuels host+/{slug}
 * - Crée host+/_u/{slug} (Domains Dokploy + upstream Traefik fiable)
 */
export async function ensurePortalSlugRoute(input: {
  applicationId: string;
  slug: string;
  port?: number;
}): Promise<{ previewHost: string; publicUrl: string } | { error: string } | { skipped: true }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  const base = previewBase();
  if (!base) {
    return { skipped: true };
  }

  const slug = input.slug.trim().toLowerCase();
  const publicPath = `/${slug}`;
  const upstreamPath = `${DOKPLOY_UPSTREAM_PREFIX}/${slug}`;
  const previewHost = `${base.host}${publicPath}`;
  const publicUrl = `${base.origin}${publicPath}`;
  const port = input.port && Number.isFinite(input.port) ? input.port : 80;

  try {
    const existing = await dokploy(
      config,
      `domain.byApplicationId?applicationId=${encodeURIComponent(input.applicationId)}`,
      undefined,
      "GET",
    );
    const list = Array.isArray(existing) ? existing : [];
    let hasUpstreamDomain = false;

    for (const item of list) {
      if (!item || typeof item !== "object") {
        continue;
      }
      const host = readString(item, "host")?.toLowerCase();
      const itemPath = (readString(item, "path") || "/").replace(/\/$/, "") || "/";
      const domainId = readString(item, "domainId") ?? readString(item, "id");
      if (host !== base.host || !domainId) {
        continue;
      }
      // Ancien domaine public /{slug} : vole le portail → à retirer
      if (itemPath === publicPath) {
        await dokploy(config, "domain.delete", { domainId }).catch((error) => {
          console.error(error instanceof Error ? error.message : "dokploy-domain-delete");
        });
        continue;
      }
      if (itemPath === upstreamPath) {
        hasUpstreamDomain = true;
      }
    }

    if (!hasUpstreamDomain) {
      await dokploy(config, "domain.create", {
        host: base.host,
        path: upstreamPath,
        port,
        https: base.https,
        certificateType: "none",
        applicationId: input.applicationId,
        domainType: "application",
        stripPath: true,
        internalPath: "/",
        forwardAuthEnabled: false,
      });
    }

    return { previewHost, publicUrl };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "dokploy-domain");
    return { error: publicMessage(error) };
  }
}

/** @deprecated alias — on ne crée plus de domaine path sur l’hôte portail. */
export const ensureDokploySlugDomain = ensurePortalSlugRoute;

/** Relit buildType + construit l’upstream /_u/{slug} (fallback Docker). */
export async function resolveDokployUpstream(
  applicationId: string,
  slug?: string,
): Promise<{ upstreamUrl: string; port: number } | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  try {
    const payload = await dokploy(
      config,
      `application.one?applicationId=${encodeURIComponent(applicationId)}`,
      undefined,
      "GET",
    );
    const appName = readString(payload, "appName");
    if (!appName || !/^[a-zA-Z0-9._-]+$/.test(appName)) {
      return { error: "Dokploy : appName introuvable." };
    }
    const buildType = (readString(payload, "buildType") ?? "static").toLowerCase();
    const port = buildType === "static" ? 80 : 3000;
    const base = previewBase();
    const cleanSlug = (slug ?? "").trim().toLowerCase();
    const upstreamUrl =
      base && cleanSlug
        ? `${base.origin}${DOKPLOY_UPSTREAM_PREFIX}/${cleanSlug}`
        : `http://${appName}:${port}`;
    return { upstreamUrl, port };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "dokploy-upstream");
    return { error: publicMessage(error) };
  }
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function countDeployments(config: DokployConfig, applicationId: string) {
  try {
    const payload = await dokploy(
      config,
      `deployment.all?applicationId=${encodeURIComponent(applicationId)}`,
      undefined,
      "GET",
    );
    return asDeployments(payload).length;
  } catch {
    return 0;
  }
}

async function ensureDeploymentQueued(config: DokployConfig, applicationId: string, title: string) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await dokploy(
      config,
      "application.deploy",
      {
        applicationId,
        title: attempt === 1 ? title : `${title} (relance ${attempt})`,
      },
      "POST",
      45_000,
    );

    for (let poll = 0; poll < 6; poll += 1) {
      await sleep(1_500);
      if ((await countDeployments(config, applicationId)) > 0) {
        return;
      }
    }
  }

  throw new Error(
    "Dokploy a accepté le déploiement mais aucun build n’est apparu. Cliquez Deploy dans Dokploy ou vérifiez la file (Overview → Deployments).",
  );
}

export async function deleteDokployApplication(applicationId: string): Promise<{ ok: true } | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  try {
    await dokploy(config, "application.delete", { applicationId });
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? "");
    // Déjà supprimée dans Dokploy → OK pour nettoyer le portail
    if (/\b404\b/i.test(message) || /not found/i.test(message)) {
      return { ok: true };
    }
    console.error(message || "dokploy-delete");
    return { error: publicMessage(error) };
  }
}

export type DokployDeployment = {
  deploymentId: string;
  status: "running" | "done" | "error" | string;
  errorMessage: string | null;
  createdAt: string | null;
};

export type LatestDeployment = {
  status: "deploying" | "online" | "failed";
  deploymentId: string | null;
  errorMessage: string | null;
};

function asDeployments(payload: unknown): DokployDeployment[] {
  const list = Array.isArray(payload) ? payload : [];
  return list
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }
      const row = item as Record<string, unknown>;
      const deploymentId = readString(row, "deploymentId");
      if (!deploymentId) {
        return null;
      }
      const status = readString(row, "status") ?? "running";
      const errorMessage = readString(row, "errorMessage");
      const createdAt = readString(row, "createdAt");
      return { deploymentId, status, errorMessage, createdAt };
    })
    .filter((item): item is DokployDeployment => Boolean(item));
}

export function latestDeploymentStatus(deployments: DokployDeployment[]): LatestDeployment {
  if (deployments.length === 0) {
    return { status: "deploying", deploymentId: null, errorMessage: null };
  }
  const sorted = [...deployments].sort((a, b) => {
    const left = a.createdAt ? Date.parse(a.createdAt) : 0;
    const right = b.createdAt ? Date.parse(b.createdAt) : 0;
    return right - left;
  });
  const latest = sorted[0];
  if (latest.status === "done") {
    return { status: "online", deploymentId: latest.deploymentId, errorMessage: null };
  }
  if (latest.status === "error") {
    return {
      status: "failed",
      deploymentId: latest.deploymentId,
      errorMessage: latest.errorMessage || "Le déploiement Dokploy a échoué.",
    };
  }
  return { status: "deploying", deploymentId: latest.deploymentId, errorMessage: null };
}

export async function listDeployments(
  applicationId: string,
): Promise<DokployDeployment[] | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  try {
    const payload = await dokploy(
      config,
      `deployment.all?applicationId=${encodeURIComponent(applicationId)}`,
      undefined,
      "GET",
    );
    return asDeployments(payload);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "dokploy-deployments");
    return { error: publicMessage(error) };
  }
}

export async function readDeploymentLogs(
  deploymentId: string,
  tail = 200,
): Promise<{ logs: string } | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  try {
    const query = `deployment.readLogs?deploymentId=${encodeURIComponent(deploymentId)}&tail=${tail}`;
    let payload: unknown;
    try {
      payload = await dokploy(config, query, undefined, "GET");
    } catch {
      payload = await dokploy(config, "deployment.readLogs", { deploymentId, tail });
    }
    if (typeof payload === "string") {
      return { logs: payload };
    }
    const nested = payload && typeof payload === "object" ? readString(payload as Record<string, unknown>, "logs") : null;
    return { logs: nested ?? (payload == null ? "" : String(payload)) };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "dokploy-logs");
    return { error: publicMessage(error) };
  }
}

export async function redeployApplication(
  applicationId: string,
  title?: string,
): Promise<{ ok: true } | { error: string }> {
  const config = dokployConfig();
  if ("error" in config) {
    return config;
  }

  try {
    await dokploy(config, "application.deploy", {
      applicationId,
      ...(title ? { title } : {}),
    });
    return { ok: true };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "dokploy-redeploy");
    return { error: publicMessage(error) };
  }
}
