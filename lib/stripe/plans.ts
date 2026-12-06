/**
 * Configuration des plans d'abonnement FicheIA.
 *
 * Les `priceId` viennent de Stripe : Dashboard → Catalogue de produits.
 * Crée 2 produits récurrents mensuels (Étudiant 4,99 €, Premium 9,99 €),
 * récupère leurs `price_id` (commence par `price_…`) et colle-les dans
 * `.env.local` :
 *
 *   NEXT_PUBLIC_STRIPE_PRICE_STUDENT=price_xxxxx
 *   NEXT_PUBLIC_STRIPE_PRICE_PREMIUM=price_xxxxx
 *
 * Ces deux variables sont volontairement PUBLIQUES (préfixe NEXT_PUBLIC_)
 * car le price_id n'est pas un secret — c'est juste un identifiant.
 */

import type { Plan } from "@/lib/usePlan";

export type PlanConfig = {
  id: Plan;
  name: string;
  /** Prix mensuel affiché à l'utilisateur (string formatée FR). */
  priceLabel: string;
  /** Montant brut en euros (pour les calculs internes). */
  priceEur: number;
  /** ID de prix Stripe (récurrent mensuel). null = plan gratuit. */
  priceId: string | null;
  description: string;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Record<Plan, PlanConfig> = {
  free: {
    id: "free",
    name: "Gratuit",
    priceLabel: "0 €",
    priceEur: 0,
    priceId: null,
    description: "Pour découvrir FicheIA sans engagement.",
    features: [
      "3 fiches IA par mois",
      "Modèle Claude Haiku (rapide)",
      "Flashcards + Quiz inclus",
      "Export imprimable",
    ],
  },
  student: {
    id: "student",
    name: "Étudiant",
    priceLabel: "4,99 €",
    priceEur: 4.99,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STUDENT || null,
    description: "Le plan idéal pour réviser toute l'année.",
    features: [
      "Fiches IA illimitées",
      "Modèle Claude Sonnet (qualité)",
      "Page Rédaction manuelle",
      "Sauvegarde de tes fiches",
      "Support prioritaire",
    ],
    highlight: true,
  },
  premium: {
    id: "premium",
    name: "Premium",
    priceLabel: "9,99 €",
    priceEur: 9.99,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM || null,
    description: "Le maximum, pour les bûcheurs.",
    features: [
      "Tout du plan Étudiant",
      "Modèle Claude Opus (le top)",
      "Choix manuel du modèle",
      "Badge Premium doré",
      "Accès anticipé aux nouveautés",
    ],
  },
};

export const PAID_PLANS: PlanConfig[] = [PLANS.student, PLANS.premium];
export const ALL_PLANS: PlanConfig[] = [PLANS.free, PLANS.student, PLANS.premium];

/**
 * Helper inverse : retrouve un plan à partir d'un `price_id` Stripe.
 * Utilisé par le webhook pour mapper "checkout réussi → plan utilisateur".
 */
export function planFromPriceId(priceId: string | null | undefined): Plan {
  if (!priceId) return "free";
  if (priceId === PLANS.student.priceId) return "student";
  if (priceId === PLANS.premium.priceId) return "premium";
  return "free";
}
