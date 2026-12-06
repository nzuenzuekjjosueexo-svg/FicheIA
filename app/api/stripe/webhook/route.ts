/**
 * POST /api/stripe/webhook
 * ------------------------------------------------------------------
 * Webhook Stripe — événements d'abonnement.
 *
 * Stripe nous notifie quand :
 *   - Un checkout aboutit (checkout.session.completed)
 *   - Un abonnement est créé / mis à jour (customer.subscription.*)
 *   - Un abonnement est annulé (customer.subscription.deleted)
 *
 * On met à jour `profiles.plan` en conséquence via le client Supabase admin
 * (service_role, contourne RLS).
 *
 * Sécurité :
 *   - Le body est lu en RAW puis vérifié via stripe.webhooks.constructEvent
 *     avec STRIPE_WEBHOOK_SECRET. Aucune requête non signée n'est traitée.
 *
 * Pour le dev local : lance
 *   stripe listen --forward-to localhost:3000/api/stripe/webhook
 * et copie le `whsec_…` affiché dans STRIPE_WEBHOOK_SECRET.
 */

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, stripeConfigured } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { planFromPriceId } from "@/lib/stripe/plans";
import type { Plan } from "@/lib/usePlan";

export const runtime = "nodejs";
// Stripe a besoin du body brut pour vérifier la signature : pas de cache
// et pas de transformation par Next.js.
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!stripeConfigured) {
    return NextResponse.json(
      { error: "Stripe non configuré." },
      { status: 500 }
    );
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[stripe webhook] STRIPE_WEBHOOK_SECRET manquant.");
    return NextResponse.json(
      { error: "Webhook non configuré (STRIPE_WEBHOOK_SECRET)." },
      { status: 500 }
    );
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Header stripe-signature manquant." },
      { status: 400 }
    );
  }

  // ---- 1. Lecture du body en RAW ----
  const rawBody = await req.text();

  // ---- 2. Vérification de la signature ----
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe webhook] Signature invalide :", err);
    return NextResponse.json(
      { error: "Signature invalide." },
      { status: 400 }
    );
  }

  // ---- 3. Traitement de l'événement ----
  try {
    const admin = createAdminClient();

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const supabaseUserId =
          (session.metadata?.supabase_user_id as string | undefined) || null;
        const customerId =
          typeof session.customer === "string" ? session.customer : null;

        if (supabaseUserId && customerId) {
          // On récupère l'abonnement créé pour connaître le price_id réel
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : null;

          let plan: Plan = "free";
          if (subscriptionId) {
            const sub = await stripe.subscriptions.retrieve(subscriptionId);
            const item = sub.items.data[0];
            plan = planFromPriceId(item?.price.id);
          } else if (session.metadata?.plan) {
            plan = (session.metadata.plan as Plan) || "free";
          }

          await admin
            .from("profiles")
            .update({
              plan,
              stripe_customer_id: customerId,
            })
            .eq("id", supabaseUserId);
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : null;
        if (!customerId) break;

        const status = sub.status;
        const item = sub.items.data[0];
        const newPlan: Plan =
          status === "active" || status === "trialing"
            ? planFromPriceId(item?.price.id)
            : "free";

        await admin
          .from("profiles")
          .update({ plan: newPlan })
          .eq("stripe_customer_id", customerId);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : null;
        if (!customerId) break;

        await admin
          .from("profiles")
          .update({ plan: "free" })
          .eq("stripe_customer_id", customerId);
        break;
      }

      default:
        // Événement non pris en charge — on l'ignore poliment.
        break;
    }

    return NextResponse.json({ received: true });
  } catch (e) {
    console.error("[stripe webhook] erreur de traitement :", e);
    // On renvoie 500 pour que Stripe retry plus tard
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur interne." },
      { status: 500 }
    );
  }
}
