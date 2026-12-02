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
