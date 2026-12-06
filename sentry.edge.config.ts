/**
 * Sentry — configuration côté Edge runtime (middleware, edge routes).
 *
 * ⚠️  À décommenter après `npm install @sentry/nextjs`.
 *     Voir sentry.client.config.ts pour le détail.
 */

export {};

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN;

if (dsn) {
  // ------------------- ACTIVATION SENTRY (décommente après install) -------------------
  //
  // import * as Sentry from "@sentry/nextjs";
  //
  // Sentry.init({
  //   dsn,
  //   tracesSampleRate: 0.1,
  //   enabled: process.env.NODE_ENV === "production",
  //   environment: process.env.NODE_ENV,
  // });
  //
  // (globalThis as unknown as { Sentry: typeof Sentry }).Sentry = Sentry;
  // -------------------------------------------------------------------------------------
}
