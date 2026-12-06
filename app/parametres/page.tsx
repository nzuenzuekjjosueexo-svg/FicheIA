import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SettingsClient, { type PreferredModel } from "./SettingsClient";
import { isOpusUnlockedForTesting } from "@/lib/generate/shared";
import type { Plan } from "@/lib/usePlan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paramètres — FicheIA",
  description: "Gère ton compte, ton thème et tes préférences FicheIA.",
};

export default async function ParametresPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-app">Paramètres</h1>
        <p className="mt-4 text-muted">
          Supabase doit être configuré. Ajoute tes clés dans
          <code className="mx-1 px-1 py-0.5 rounded bg-surface-2 text-sm">.env.local</code>
          puis relance le serveur.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/parametres");
  }

  // On essaie d'abord avec la nouvelle colonne `preferred_model`
  // (migration 004). Si elle n'existe pas, on retombe sur l'ancien select.
  let plan: Plan = "free";
  let hasStripeCustomer = false;
  let initialPreferredModel: PreferredModel = "auto";

  const full = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id, preferred_model")
    .eq("id", user.id)
    .maybeSingle();

  if (full.error && /preferred_model/i.test(full.error.message)) {
    const fallback = await supabase
      .from("profiles")
      .select("plan, stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    plan = (fallback.data?.plan as Plan | undefined) || "free";
    hasStripeCustomer = !!fallback.data?.stripe_customer_id;
  } else {
    const p = full.data as
      | {
          plan?: Plan;
          stripe_customer_id?: string | null;
          preferred_model?: PreferredModel | null;
        }
      | null;
    plan = (p?.plan as Plan | undefined) || "free";
    hasStripeCustomer = !!p?.stripe_customer_id;
    initialPreferredModel = (p?.preferred_model as PreferredModel) || "auto";
  }

  return (
    <SettingsClient
      email={user.email || ""}
      avatarUrl={(user.user_metadata?.avatar_url as string | undefined) || null}
      initialPlan={plan}
      hasStripeCustomer={hasStripeCustomer}
      initialPreferredModel={initialPreferredModel}
      opusUnlockedForTesting={isOpusUnlockedForTesting()}
    />
  );
}
