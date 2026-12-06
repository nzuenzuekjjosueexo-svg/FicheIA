/**
 * POST /api/stripe/portal
 * ------------------------------------------------------------------
 * Crée une session du Customer Portal Stripe et redirige l'utilisateur
 * (changer la carte, annuler l'abonnement, voir les factures, etc.).
 *
 * Pré-requis : l'utilisateur doit déjà avoir un `stripe_customer_id`
 * (créé lors du premier checkout).
 *
 * Note : pour que le portail fonctionne en mode test, il faut activer
 * la "Customer Portal" dans le Dashboard Stripe :
 *   Settings → Billing → Customer portal → Save.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe, stripeConfigured } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    if (!stripeConfigured) {
      return NextResponse.json(
        { error: "Stripe n'est pas configuré." },
        { status: 500 }
      );
    }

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

    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();

    const customerId = profile?.stripe_customer_id as string | undefined;
    if (!customerId) {
      return NextResponse.json(
        {
          error:
            "Tu n'as pas encore d'abonnement actif. Passe par la page Tarifs pour souscrire.",
        },
        { status: 400 }
      );
    }

    const origin = new URL(req.url).origin;
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/parametres`,
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("/api/stripe/portal error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur inconnue." },
      { status: 500 }
    );
  }
}
