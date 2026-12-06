/**
 * POST /api/account/delete
 * ------------------------------------------------------------------
 * Supprime DÉFINITIVEMENT le compte de l'utilisateur connecté.
 *
 * Étapes :
 *   1. On vérifie qu'un utilisateur est bien authentifié.
 *   2. On lit son `stripe_customer_id` depuis profiles.
 *   3. Si présent : on annule TOUS ses abonnements actifs côté Stripe
 *      (best-effort — on logue les erreurs sans bloquer la suppression).
 *      On supprime aussi le customer Stripe pour ne laisser aucun
 *      orphelin dans le dashboard.
 *   4. On supprime sa ligne dans profiles (cascade → generations, manual_fiches).
 *   5. On supprime l'utilisateur côté Auth via la service_role key
 *      (cela invalide aussi ses sessions).
 *
 * Sécurité :
 *   - Aucun id en paramètre : on agit UNIQUEMENT sur le user connecté.
 *   - Service role utilisée uniquement côté serveur, jamais exposée.
 *
 * Rate-limit : 3 suppressions/jour/utilisateur (cf. lib/rate-limit.ts).
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe, stripeConfigured } from "@/lib/stripe/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connecte-toi d'abord." },
        { status: 401 }
      );
    }

    // Rate limit : max 3 suppressions/jour (protège des floods et des
    // erreurs côté client qui boucleraient).
    const rl = rateLimit({
      key: `account-delete:${user.id}`,
      limit: 3,
      windowMs: 24 * 60 * 60 * 1000,
    });
    if (!rl.ok) {
      return NextResponse.json(
        {
          error: `Trop de tentatives de suppression. Réessaye dans ${rl.retryAfterSec}s.`,
        },
        { status: 429 }
      );
    }
    // IP secondaire (au cas où le même IP spam plusieurs comptes)
    const ipKey = getClientIp(req);
    if (ipKey) {
      const rlIp = rateLimit({
        key: `account-delete-ip:${ipKey}`,
        limit: 10,
        windowMs: 24 * 60 * 60 * 1000,
      });
      if (!rlIp.ok) {
        return NextResponse.json(
          { error: "Trop de requêtes depuis cette adresse." },
          { status: 429 }
        );
      }
    }

    const admin = createAdminClient();

    // 1. Lecture du customer Stripe (pour annuler son abonnement)
    const { data: profile } = await admin
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    const customerId = profile?.stripe_customer_id as string | null;

    // 2. Annulation Stripe (best-effort, n'empêche jamais la suppression)
    if (customerId && stripeConfigured) {
      try {
        // On liste TOUS les abonnements (actifs, en pause, en essai…)
        const subs = await stripe.subscriptions.list({
          customer: customerId,
          status: "all",
          limit: 100,
        });
        for (const sub of subs.data) {
          // On ne touche pas aux abonnements déjà finis (canceled / incomplete_expired)
          if (
            sub.status === "canceled" ||
            sub.status === "incomplete_expired"
          ) {
            continue;
          }
          try {
            await stripe.subscriptions.cancel(sub.id, {
              invoice_now: false,
              prorate: false,
            });
          } catch (err) {
            console.error(
              `[account/delete] cancel sub ${sub.id} a échoué :`,
              err
            );
          }
        }
        // Suppression du customer (best-effort)
        try {
          await stripe.customers.del(customerId);
        } catch (err) {
          console.error(
            `[account/delete] suppression customer Stripe a échoué :`,
            err
          );
        }
      } catch (err) {
        // Erreur Stripe globale → on logue, on continue la suppression
        console.error("[account/delete] Stripe cleanup error:", err);
      }
    }

    // 3. Supprime le profil (cascade sur generations, manual_fiches)
    const { error: deleteProfileErr } = await admin
      .from("profiles")
      .delete()
      .eq("id", user.id);
    if (deleteProfileErr) {
      console.error("Erreur suppression profil :", deleteProfileErr);
    }

    // 4. Supprime l'utilisateur côté Auth
    const { error: deleteAuthErr } = await admin.auth.admin.deleteUser(user.id);
    if (deleteAuthErr) throw deleteAuthErr;

    // 5. Sign out côté serveur (force le clear des cookies)
    await supabase.auth.signOut();

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("/api/account/delete error:", e);
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? e.message
            : "Impossible de supprimer ton compte pour l'instant.",
      },
      { status: 500 }
    );
  }
}
