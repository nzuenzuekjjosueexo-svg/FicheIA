/**
 * Client Supabase "admin" — utilise la SERVICE_ROLE_KEY.
 *
 * ⚠️  À N'UTILISER QUE CÔTÉ SERVEUR.
 *     Cette clé contourne toutes les Row Level Security policies, donc
 *     elle ne doit JAMAIS être exposée au navigateur (pas de NEXT_PUBLIC_).
 *
 * Cas d'usage prévus :
 *   - Webhook Stripe : mettre à jour profiles.plan suite à un événement.
 *   - Endpoint /api/account/delete : supprimer l'utilisateur côté Auth.
 *   - Tout job background qui doit agir au nom d'un user spécifique.
 */

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Supabase admin client : NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant. " +
        "Ajoute SUPABASE_SERVICE_ROLE_KEY dans .env.local (Settings → API → service_role)."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
