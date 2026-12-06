"use client";

/**
 * usePlan() — hook React qui lit le plan d'abonnement de l'utilisateur connecté
 * depuis la table Supabase `profiles` et reste à jour en temps réel (Realtime).
 *
 * Utilisation :
 *   const { plan, isFree, isStudent, isPremium, isLoading } = usePlan();
 *
 *   if (isPremium) return <BadgeOr />;
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Plan = "free" | "student" | "premium";

export type UsePlanResult = {
  plan: Plan;
  isFree: boolean;
  isStudent: boolean;
  isPremium: boolean;
  isPaid: boolean;
  isLoading: boolean;
  userId: string | null;
};

export function usePlan(): UsePlanResult {
  const [plan, setPlan] = useState<Plan>("free");
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  // Un nom de canal unique par instance de hook. Sinon, quand plusieurs
  // composants (Navbar + /generate + Tarifs…) appellent tous usePlan() avec
  // le même userId, Supabase renvoie le même canal déjà « subscribe » et le
  // 2e .on() lève : "cannot add postgres_changes callbacks after subscribe()".
  const realtimeInstanceId = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `r-${Math.random().toString(36).slice(2, 11)}`
  );

  useEffect(() => {
    let active = true;

    // 1) Lecture initiale : on récupère l'utilisateur courant puis son plan.
    const load = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!active) return;

        if (!user) {
          setPlan("free");
          setUserId(null);
          setIsLoading(false);
          return;
        }

        setUserId(user.id);

        const { data: profile } = await supabase
          .from("profiles")
          .select("plan")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        const next = (profile?.plan as Plan | undefined) || "free";
        setPlan(next);
      } catch {
        // En cas d'erreur (Supabase non configuré, etc.), on reste sur "free".
        if (active) setPlan("free");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [supabase]);

  // 2) Abonnement Realtime aux changements sur la ligne de l'utilisateur.
  //    Quand Stripe met à jour son plan via webhook, l'UI s'actualise live.
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`profile-plan:${userId}:${realtimeInstanceId.current}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          const next = (payload.new as { plan?: Plan } | undefined)?.plan;
          if (next === "free" || next === "student" || next === "premium") {
            setPlan(next);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId]);

  // 3) Quand le plan devient "premium", on pose une classe sur <html> pour
  //    que la CSS globale (globals.css) active le gradient doré.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("premium-gradient", plan === "premium");
  }, [plan]);

  return {
    plan,
    isFree: plan === "free",
    isStudent: plan === "student",
    isPremium: plan === "premium",
    isPaid: plan === "student" || plan === "premium",
    isLoading,
    userId,
  };
}
