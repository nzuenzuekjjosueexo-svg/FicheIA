/**
 * Wrapper Sentry safe — fonctionne aussi sans le package `@sentry/nextjs`.
 *
 * Pourquoi ce wrapper ?
 *   - On veut pouvoir écrire `captureException(err, ctx)` partout dans le
 *     code SANS avoir à importer Sentry à chaque endroit.
 *   - Tant que `NEXT_PUBLIC_SENTRY_DSN` est vide → no-op silencieux
 *     (utile en dev, en CI, pour les forks…).
 *   - Si Sentry est configuré (DSN remplie + package installé via
 *     `npm install @sentry/nextjs` + fichiers `sentry.*.config.ts` à la
 *     racine), les erreurs sont envoyées via le SDK chargé globalement.
 *
 * Pour activer Sentry :
 *   1. `npm install @sentry/nextjs`
 *   2. Compte gratuit sur https://sentry.io → projet Next.js → copie la DSN
 *   3. Mets-la dans `.env.local` + Vercel :
 *        NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@oXXX.ingest.sentry.io/YYY
 *   4. Décommente les imports dans `sentry.client.config.ts` &
 *      `sentry.server.config.ts` (instructions dans ces fichiers)
 *   5. Wrap `next.config.ts` avec `withSentryConfig` (cf. DEPLOY.md)
 *   6. Redémarre. Les erreurs sont envoyées automatiquement.
 */

type ErrContext = Record<string, unknown>;

const SENTRY_ENABLED = !!process.env.NEXT_PUBLIC_SENTRY_DSN;

// Sentry expose un objet global `__SENTRY__` quand le SDK est init.
// On l'utilise pour détecter qu'on peut capturer sans avoir à importer
// statiquement le module (qui n'existe peut-être pas).
type SentryLike = {
  captureException?: (err: unknown) => void;
  captureMessage?: (msg: string) => void;
  withScope?: (
    cb: (scope: { setExtras: (c: ErrContext) => void }) => void
  ) => void;
};

function getSentry(): SentryLike | null {
  if (!SENTRY_ENABLED) return null;
  try {
    // Si le SDK Sentry est chargé via les fichiers de config à la racine,
    // il s'enregistre sur globalThis.
    const g = globalThis as unknown as { Sentry?: SentryLike };
    return g.Sentry ?? null;
  } catch {
    return null;
  }
}

/** Capture une exception. No-op silencieux si Sentry n'est pas configuré. */
export function captureException(err: unknown, context?: ErrContext): void {
  const Sentry = getSentry();
  if (!Sentry || typeof Sentry.captureException !== "function") return;
  try {
    if (context && typeof Sentry.withScope === "function") {
      Sentry.withScope((scope) => {
        scope.setExtras(context);
        Sentry.captureException?.(err);
      });
    } else {
      Sentry.captureException(err);
    }
  } catch {
    // Sentry plante ? On ignore — on ne veut pas masquer l'erreur d'origine.
  }
}

/** Capture un message simple (info / warning). */
export function captureMessage(message: string, context?: ErrContext): void {
  const Sentry = getSentry();
  if (!Sentry || typeof Sentry.captureMessage !== "function") return;
  try {
    if (context && typeof Sentry.withScope === "function") {
      Sentry.withScope((scope) => {
        scope.setExtras(context);
        Sentry.captureMessage?.(message);
      });
    } else {
      Sentry.captureMessage(message);
    }
  } catch {}
}
