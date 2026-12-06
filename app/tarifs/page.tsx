import { createClient } from "@/lib/supabase/server";
import PricingPlans from "./PricingPlans";
import type { Plan } from "@/lib/usePlan";

export const dynamic = "force-dynamic";

/**
 * Page publique /tarifs — présente les 3 plans et le CTA d'abonnement.
 *
 * On résout le plan courant côté serveur pour pouvoir cocher la bonne
 * carte sans flash. (Le hook usePlan() côté client met à jour la suite
 * en temps réel via Realtime si l'abonnement change.)
 */
export default async function TarifsPage() {
  let currentPlan: Plan = "free";
  let isLoggedIn = false;

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isLoggedIn = true;
        const { data } = await supabase
          .from("profiles")
          .select("plan")
          .eq("id", user.id)
          .maybeSingle();
        currentPlan = (data?.plan as Plan | undefined) || "free";
      }
    } catch {
      // ignoré : Supabase pas configuré
    }
  }

  return <PricingPlans initialPlan={currentPlan} initialLoggedIn={isLoggedIn} />;
}
