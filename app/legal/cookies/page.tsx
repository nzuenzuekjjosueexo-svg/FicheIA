import type { Metadata } from "next";
import Link from "next/link";
import CookieSettingsButton from "./CookieSettingsButton";

export const metadata: Metadata = {
  title: "Politique des cookies",
  description:
    "Comment FicheIA utilise les cookies et comment tu peux modifier ton choix à tout moment.",
};

export default function CookiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <h1 className="text-3xl sm:text-4xl font-bold text-app">
        Politique des cookies
      </h1>
      <p className="text-muted mt-2">
        Cette page sera complétée par l&apos;équipe juridique. En attendant,
        voici les grandes lignes en français simple.
      </p>

      <section
        className="mt-8 rounded-2xl border bg-surface p-6 sm:p-8 space-y-4"
        style={{ borderColor: "var(--c-border)" }}
      >
        <h2 className="text-xl font-bold text-app">Ce qu&apos;on utilise</h2>
        <p className="text-sm text-muted leading-relaxed">
          On utilise deux catégories de cookies / stockage local :
        </p>
        <ul className="text-sm text-muted leading-relaxed list-disc pl-5 space-y-2">
          <li>
            <strong className="text-app">Essentiels</strong> — Indispensables
            au fonctionnement (session de connexion Supabase, panier
            d&apos;abonnement Stripe, thème graphique). On ne peut pas les
            désactiver sans casser l&apos;app.
          </li>
          <li>
            <strong className="text-app">Analyse anonyme</strong> — Plausible,
            qui mesure le nombre de visites par page de façon agrégée et
            anonyme. Pas de tracking publicitaire, pas de revente de
            données, conforme RGPD.
          </li>
        </ul>

        <h2 className="text-xl font-bold text-app mt-6">
          Comment changer ton choix
        </h2>
        <p className="text-sm text-muted leading-relaxed">
          Ton choix est stocké dans le navigateur (clé{" "}
          <code className="px-1 py-0.5 rounded bg-surface-2 text-xs">
            ficheia:cookie-consent
          </code>
          ). Tu peux le modifier à tout moment :
        </p>
        <CookieSettingsButton />

        <h2 className="text-xl font-bold text-app mt-6">
          Page bientôt rédigée
        </h2>
        <p className="text-sm text-muted leading-relaxed italic">
          La version juridique complète sera ajoutée par le créateur de
          l&apos;app. En attendant, si tu as une question :
          <Link
            href="/parametres"
            className="underline ml-1"
            style={{ color: "var(--c-primary)" }}
          >
            contacte-nous via ton compte
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
