/**
 * POST /api/stripe/checkout
 * ------------------------------------------------------------------
 * Crée une session Stripe Checkout pour un plan donné et retourne
 * l'URL vers laquelle le navigateur doit rediriger.
 *
 * Body JSON attendu : { plan: "student" | "premium" }
 *
 * Pré-requis :
 *   - L'utilisateur doit être connecté (sinon 401).
 *   - STRIPE_SECRET_KEY + le bon NEXT_PUBLIC_STRIPE_PRICE_* doivent être set.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe, stripeConfigured } from "@/lib/stripe/server";
import { PLANS } from "@/lib/stripe/plans";
import type { Plan } from "@/lib/usePlan";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { captureException } from "@/lib/sentry";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // Rate limit : 10 checkouts / min / IP (large mais protège des floods)
    const ip = getClientIp(req) || "unknown";
    const rl = rateLimit({
      key: `checkout:ip:${ip}`,
      limit: 10,
      windowMs: 60_000,
    });
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Trop de requêtes, réessaye dans ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    if (!stripeConfigured) {
      return NextResponse.json(
        { error: "Stripe n'est pas configuré. Ajoute STRIPE_SECRET_KEY dans .env.local." },
        { status: 500 }
      );
    }

    const { plan } = (await req.json().catch(() => ({}))) as { plan?: Plan };
    if (plan !== "student" && plan !== "premium") {
      return NextResponse.json(
        { error: "Plan invalide. Utilise 'student' ou 'premium'." },
        { status: 400 }
      );
    }

    const planConfig = PLANS[plan];
    if (!planConfig.priceId) {
      return NextResponse.json(
        {
          error: `Le price_id Stripe du plan ${planConfig.name} n'est pas configuré. Ajoute NEXT_PUBLIC_STRIPE_PRICE_${plan.toUpperCase()} dans .env.local.`,
        },
        { status: 500 }
      );
    }

    // ---- 1. Authentification ----
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) {
      return NextResponse.json(
        { error: "Connecte-toi pour t'abonner." },
        { status: 401 }
      );
    }

    // ---- 2. Récupère ou crée le customer Stripe ----
    // On stocke `stripe_customer_id` dans profiles pour réutiliser le même
    // customer si l'utilisateur revient s'abonner après avoir annulé.
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("stripe_customer_id, email")
      .eq("id", user.id)
      .maybeSingle();

    let customerId = profile?.stripe_customer_id as string | null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      await admin
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
    }

    // ---- 3. Crée la Checkout Session ----
    const origin = new URL(req.url).origin;
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: planConfig.priceId, quantity: 1 }],
      allow_promotion_codes: true,
      success_url: `${origin}/parametres?checkout=success`,
      cancel_url: `${origin}/tarifs?checkout=cancelled`,
      metadata: {
        supabase_user_id: user.id,
        plan,
      },
      subscription_data: {
        metadata: {
          supabase_user_id: user.id,
          plan,
        },
      },
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe n'a pas renvoyé d'URL de checkout." },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (e: unknown) {
    console.error("/api/stripe/checkout error:", e);
    captureException(e, { route: "/api/stripe/checkout" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur inconnue." },
      { status: 500 }
    );
  }
}
