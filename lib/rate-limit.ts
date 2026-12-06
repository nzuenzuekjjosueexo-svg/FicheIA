/**
 * Rate limiter en mémoire — version simple "sliding window".
 *
 * Principe : on stocke pour chaque clé un tableau des timestamps des
 * dernières requêtes, et on compte combien tombent dans la fenêtre.
 *
 * ⚠️  Limites importantes :
 *   - En mémoire = par instance (process) Node. Sur Vercel, plusieurs
 *     instances peuvent tourner en parallèle, donc le compteur n'est
 *     pas global. C'est volontaire pour la v1 (zéro coût, zéro dep).
 *   - Sur un cold-start, le compteur repart à zéro.
 *   - À terme, migrer vers Upstash Redis (ou KV Vercel) pour un compteur
 *     vraiment global. Le code est conçu pour pouvoir être swappé.
 *
 * Usage :
 *   import { rateLimit, getClientIp } from "@/lib/rate-limit";
 *
 *   const ip = getClientIp(req);
 *   const rl = rateLimit({ key: `route:${ip}`, limit: 5, windowMs: 60_000 });
 *   if (!rl.ok) {
 *     return NextResponse.json(
 *       { error: `Trop de requêtes, réessaye dans ${rl.retryAfterSec}s.` },
 *       { status: 429 }
 *     );
 *   }
 */

type Bucket = number[];

const STORE: Map<string, Bucket> = new Map();

export type RateLimitOptions = {
  /** Identifiant unique de la fenêtre (ex: `generate:ip:1.2.3.4`). */
  key: string;
  /** Nombre maximum de requêtes autorisées dans la fenêtre. */
  limit: number;
  /** Taille de la fenêtre en millisecondes. */
  windowMs: number;
};

export type RateLimitResult = {
  ok: boolean;
  /** Nombre de requêtes restantes (0 si bloqué). */
  remaining: number;
  /** Si bloqué : nombre de secondes avant qu'une requête redevienne possible. */
  retryAfterSec: number;
};

/**
 * Compte la requête courante dans la fenêtre. Retourne `ok: false` si on
 * dépasse la limite. La requête est COMPTÉE dans tous les cas (= sliding window).
 */
export function rateLimit(opts: RateLimitOptions): RateLimitResult {
  maybeCleanup();
  const now = Date.now();
  const windowStart = now - opts.windowMs;

  const existing = STORE.get(opts.key) ?? [];
  // On filtre les timestamps trop vieux
  const fresh = existing.filter((t) => t > windowStart);

  if (fresh.length >= opts.limit) {
    // On ne rajoute pas (sinon on punit en continu) — on renvoie l'attente
    const oldest = fresh[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + opts.windowMs - now) / 1000)
    );
    STORE.set(opts.key, fresh);
    return { ok: false, remaining: 0, retryAfterSec };
  }

  fresh.push(now);
  STORE.set(opts.key, fresh);

  return {
    ok: true,
    remaining: Math.max(0, opts.limit - fresh.length),
    retryAfterSec: 0,
  };
}

/**
 * Récupère l'IP du client depuis les headers usuels (X-Forwarded-For,
 * X-Real-IP). Vercel et la plupart des reverse proxies remplissent ces
 * headers automatiquement. Renvoie `null` si rien trouvé.
 */
export function getClientIp(req: Request | { headers: Headers }): string | null {
  const headers = "headers" in req ? req.headers : (req as Request).headers;
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    // X-Forwarded-For peut contenir plusieurs IPs séparées par ", "
    // — la première est celle du client d'origine.
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const xri = headers.get("x-real-ip");
  if (xri) return xri.trim();
  return null;
}

/**
 * Helper : nettoyage périodique du STORE pour éviter qu'il grossisse
 * indéfiniment en cas de millions de clés. Appelé automatiquement
 * toutes les 5 minutes (lazy : seulement si rateLimit a été appelé).
 */
let lastCleanup = 0;
const CLEANUP_INTERVAL = 5 * 60 * 1000;
function maybeCleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  // Heuristique : on garde 1h max d'historique, le reste est dégagé.
  const cutoff = now - 60 * 60 * 1000;
  for (const [key, bucket] of STORE.entries()) {
    const last = bucket[bucket.length - 1] ?? 0;
    if (last < cutoff) STORE.delete(key);
  }
}
