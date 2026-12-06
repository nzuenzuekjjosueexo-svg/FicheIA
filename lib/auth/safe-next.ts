/** Chemin interne sûr après login (évite les redirections ouvertes). */
const DEFAULT_AFTER_LOGIN = "/generate";

export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_AFTER_LOGIN;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return DEFAULT_AFTER_LOGIN;
  }
  if (trimmed.includes(":") || trimmed.includes("\\")) {
    return DEFAULT_AFTER_LOGIN;
  }
  return trimmed;
}
