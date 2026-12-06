/**
 * Analytics helper — wrappe Plausible côté client.
 *
 * Plausible (https://plausible.io/) est :
 *   - sans cookies
 *   - conforme RGPD
 *   - hébergé en UE
 *   - n'enregistre QUE des données agrégées et anonymes
 *
 * Malgré ça, on respecte le choix de l'utilisateur (cf. CookieBanner) :
 *   - Si l'utilisateur n'a pas accepté les cookies "analyse",
 *     l'AnalyticsProvider ne charge PAS le script Plausible.
 *   - track() devient alors un no-op silencieux.
 *
 * Pour activer Plausible :
 *   1. Crée un compte gratuit sur https://plausible.io
 *   2. Ajoute ton domaine (ex: ficheia.com)
 *   3. Dans `.env.local` et Vercel :
 *        NEXT_PUBLIC_PLAUSIBLE_DOMAIN=ficheia.com
 *   4. Redéploie.
 */

export type AnalyticsEvent =
  | "signup_completed"
  | "subscription_started"
  | "fiche_generated"
  | "quota_reached"
  | "subscription_cancelled"
  | "fiche_simplified"
  | "flashcards_exported"
  | "account_deleted";

type Props = Record<string, string | number | boolean>;

/**
 * Envoie un événement à Plausible. No-op si :
 *  - on est côté serveur (pas de window)
 *  - Plausible n'est pas configuré (NEXT_PUBLIC_PLAUSIBLE_DOMAIN absent)
 *  - l'utilisateur a refusé les cookies analytics
 *
 * Usage :
 *   import { track } from "@/lib/analytics";
 *   track("fiche_generated", { model_used: "haiku" });
 */
export function track(event: AnalyticsEvent, props?: Props): void {
  if (typeof window === "undefined") return;
  try {
    type PlausibleFn = (
      event: string,
      opts?: { props?: Props }
    ) => void;
    const w = window as unknown as { plausible?: PlausibleFn };
    if (typeof w.plausible !== "function") {
      // Le script Plausible n'est pas chargé (consentement refusé, dev, etc.).
      // En dev, on aide quand même à débugger en console.
      if (process.env.NODE_ENV !== "production") {
        console.log(`[analytics:noop] ${event}`, props || {});
      }
      return;
    }
    w.plausible(event, props ? { props } : undefined);
  } catch {
    // On ne fait jamais planter l'app à cause de l'analytics.
  }
}
