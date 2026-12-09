/** Chemins déjà pris par le portail — un domaine Dokploy /{slug} les casserait. */
const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "brand",
  "espace",
  "login",
  "momp",
  "preview",
  "favicon.ico",
  "_next",
  "_u", // path Dokploy interne (upstream Traefik), pas une preview
]);

export function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isReservedSlug(slug: string) {
  return RESERVED_SLUGS.has(slug);
}

export function parseGithubRepo(value: string): { owner: string; repository: string } | { error: string } {
  const raw = value.trim().replace(/\.git$/, "");
  let path = raw;
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const url = new URL(raw);
      if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
        return { error: "Le dépôt doit être une adresse GitHub." };
      }
      path = url.pathname;
    } catch {
      return { error: "Adresse de dépôt invalide." };
    }
  }

  const parts = path.split("/").filter(Boolean);
  if (parts.length !== 2 || !/^[\w.-]+$/.test(parts[0]) || !/^[\w.-]+$/.test(parts[1])) {
    return { error: "Indiquez le dépôt sous la forme https://github.com/compte/depot." };
  }

  return { owner: parts[0], repository: parts[1] };
}

export function normalizeBranch(value: string) {
  const branch = value.trim() || "master";
  if (branch.length > 80 || !/^[a-zA-Z0-9._\-/#]+$/.test(branch)) {
    return null;
  }
  return branch;
}

export function normalizeUpstream(value: string): { url: string | null } | { error: string } {
  const raw = value.trim();
  if (!raw) {
    return { url: null };
  }

  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { error: "L’adresse interne doit commencer par http:// ou https://." };
    }
    if (url.username || url.password) {
      return { error: "L’adresse interne ne doit pas contenir d’identifiant." };
    }
    url.hash = "";
    url.search = "";
    return { url: url.toString().replace(/\/$/, "") };
  } catch {
    return { error: "Adresse interne invalide. Exemple : http://atelier-nord:3000" };
  }
}
