/**
 * Sentry — configuration côté client (navigateur).
 *
 * ⚠️  TANT QUE TU N'AS PAS INSTALLÉ `@sentry/nextjs`, ce fichier est INACTIF.
 *     Pour activer Sentry :
 *       1. npm install @sentry/nextjs
 *       2. Décommente le bloc ci-dessous
 *       3. Wrap next.config.ts avec withSentryConfig (cf. DEPLOY.md)
 *       4. Mets ta DSN dans .env.local + Vercel :
 *            NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@oXXX.ingest.sentry.io/YYY
 *
 *  La DSN VIDE désactive Sentry silencieusement → l'app marche sans crash.
 */

// `export {}` force ce fichier à être traité comme un module isolé
// (sinon TS le voit comme un script global → conflits "Cannot redeclare").
export {};

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  // ------------------- ACTIVATION SENTRY (décommente après install) -------------------
  //
  // import * as Sentry from "@sentry/nextjs";
  //
  // Sentry.init({
  //   dsn,
  //
  //   // Quel pourcentage des transactions tracer en perf ?
  //   // 0.1 = 10% — bien pour démarrer (économise ton quota gratuit).
  //   tracesSampleRate: 0.1,
  //
  //   // Le replay enregistre les sessions où une erreur se produit.
  //   // 0.0 = jamais, 1.0 = tout. Activable plus tard si besoin.
  //   replaysSessionSampleRate: 0,
  //   replaysOnErrorSampleRate: 1.0,
  //
  //   // En dev, on évite d'envoyer du bruit à Sentry.
  //   enabled: process.env.NODE_ENV === "production",
  //
  //   environment: process.env.NODE_ENV,
  //
  //   // On expose Sentry sur globalThis pour que lib/sentry.ts puisse
  //   // l'utiliser sans import direct.
  //   beforeSend(event) {
  //     return event;
  //   },
  // });
  //
  // (globalThis as unknown as { Sentry: typeof Sentry }).Sentry = Sentry;
  // -------------------------------------------------------------------------------------

  // Stub temporaire : tant que Sentry n'est pas installé, on log juste.
  console.info(
    "[sentry.client] DSN détectée mais @sentry/nextjs n'est pas installé. " +
      "Lance `npm install @sentry/nextjs` puis décommente le code dans sentry.client.config.ts."
  );
}
