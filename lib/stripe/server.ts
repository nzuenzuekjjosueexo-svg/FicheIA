/**
 * Client Stripe (côté serveur).
 *
 * On l'importe via `import { stripe } from "@/lib/stripe/server"`.
 * Tous les appels API (création de session checkout, portail client,
 * vérification de webhook…) passent par cette instance.
 *
 * IMPORTANT : à n'importer que dans du code serveur (route handlers,
 * server actions). Ne JAMAIS l'utiliser dans un client component.
 */

import Stripe from "stripe";

if (typeof window !== "undefined") {
  // Garde-fou : si quelqu'un tente d'importer ce module côté client,
  // on plante explicitement pour éviter de fuiter la clé secrète.
  throw new Error("lib/stripe/server.ts ne doit PAS être importé côté client.");
}

const secretKey = process.env.STRIPE_SECRET_KEY;

/**
 * Si la clé n'est pas configurée, on exporte quand même un `stripe` lazy
 * qui plante au premier usage avec un message clair, pour ne pas casser
 * le build / le rendu d'autres pages.
 */
function makeStripe(): Stripe {
  if (!secretKey) {
    return new Proxy({} as Stripe, {
      get() {
        throw new Error(
          "Stripe n'est pas configuré : ajoute STRIPE_SECRET_KEY dans .env.local."
        );
      },
    });
  }
  return new Stripe(secretKey, {
    // On laisse Stripe choisir la version d'API par défaut (= la plus récente
    // que le SDK supporte). Ça évite de devoir mettre à jour à la main.
    typescript: true,
  });
}

export const stripe: Stripe = makeStripe();

export const stripeConfigured = !!secretKey;
