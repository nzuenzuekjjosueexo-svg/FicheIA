"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Crown,
  GraduationCap,
  Loader2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { ALL_PLANS, PLANS } from "@/lib/stripe/plans";
import { usePlan, type Plan } from "@/lib/usePlan";
import { track } from "@/lib/analytics";

export default function PricingPlans({
  initialPlan,
  initialLoggedIn,
}: {
  initialPlan: Plan;
  initialLoggedIn: boolean;
}) {
  // Le hook live met à jour le plan en temps réel après un checkout réussi.
  const { plan: livePlan, isLoading } = usePlan();
  const currentPlan = isLoading ? initialPlan : livePlan;

  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subscribe = async (plan: Plan) => {
    setError(null);
    if (!initialLoggedIn) {
      // Pas connecté → on redirige vers /login et on revient ici après auth.
      window.location.href = `/login?next=${encodeURIComponent(`/tarifs?subscribe=${plan}`)}`;
      return;
    }
    setLoadingPlan(plan);
    try {
      track("subscription_started", { plan });
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || `Erreur ${res.status}`);
      }
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue.");
      setLoadingPlan(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 sm:py-16">
      <div className="text-center mb-12">
        <div
          className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium mb-6 shadow-sm"
          style={{
            borderColor: "var(--c-border)",
            backgroundColor: "var(--c-surface)",
            color: "var(--c-primary)",
          }}
        >
          <Sparkles className="w-4 h-4" /> Tarifs simples, sans engagement
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-app">
          Trouve la formule qui te ressemble
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-muted">
          Commence gratuitement, abonne-toi quand tu en as besoin. Tu peux
          annuler en 1 clic depuis tes paramètres.
        </p>
      </div>

      {error && (
        <div className="mb-6 max-w-xl mx-auto rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {ALL_PLANS.map((p, index) => {
          const isCurrent = p.id === currentPlan;
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className={`relative rounded-3xl border bg-surface p-6 sm:p-8 shadow-sm transition-all hover:shadow-lg ${
                p.highlight ? "md:scale-[1.03]" : ""
              }`}
              style={{
                borderColor: p.highlight
                  ? "var(--c-primary)"
                  : "var(--c-border)",
                borderWidth: p.highlight ? 2 : 1,
              }}
            >
              {p.highlight && (
                <span
                  className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white shadow-md bg-gradient-primary"
                >
                  Le plus populaire
                </span>
              )}

              <div className="flex items-center gap-2 mb-2">
                <PlanIcon plan={p.id} />
                <h3 className="text-xl font-bold text-app">{p.name}</h3>
              </div>
              <p className="text-sm text-muted">{p.description}</p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-app">
                  {p.priceLabel}
                </span>
                {p.priceEur > 0 && (
                  <span className="text-sm text-muted">/ mois</span>
                )}
              </div>

              <ul className="mt-6 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-sm text-app">
                    <Check
                      className="w-5 h-5 flex-shrink-0"
                      style={{ color: "var(--c-primary)" }}
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                {isCurrent ? (
                  <div
                    className="w-full rounded-full px-4 py-3 text-sm font-semibold text-center border"
                    style={{
                      backgroundColor: "var(--c-primary-soft)",
                      color: "var(--c-primary)",
                      borderColor: "var(--c-border)",
                    }}
                  >
                    ✓ Plan actuel
                  </div>
                ) : p.id === "free" ? (
                  <Link
                    href="/generate"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full border px-4 py-3 text-sm font-semibold hover:bg-surface-2 transition-colors"
                    style={{
                      borderColor: "var(--c-border-strong)",
                      color: "var(--c-text)",
                    }}
                  >
                    Essayer gratuitement <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    onClick={() => subscribe(p.id)}
                    disabled={loadingPlan !== null}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-4 py-3 text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-60 transition-all"
                  >
                    {loadingPlan === p.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Redirection…
                      </>
                    ) : (
                      <>
                        S&apos;abonner — {p.priceLabel}/mois
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <p className="mt-10 text-center text-sm text-muted max-w-xl mx-auto">
        Paiement sécurisé via{" "}
        <span className="font-semibold text-app">Stripe</span>. Annule quand tu
        veux depuis ta page Paramètres — aucun frais caché, aucune mauvaise
        surprise.
      </p>
    </div>
  );
}

function PlanIcon({ plan }: { plan: Plan }) {
  if (plan === "premium") {
    return (
      <span
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-white shadow-sm"
        style={{
          backgroundImage:
            "linear-gradient(135deg, var(--c-premium-from), var(--c-premium-to))",
        }}
      >
        <Crown className="w-4 h-4" />
      </span>
    );
  }
  if (plan === "student") {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-white shadow-sm bg-gradient-primary-br">
        <GraduationCap className="w-4 h-4" />
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center w-8 h-8 rounded-lg"
      style={{
        backgroundColor: "var(--c-surface-2)",
        color: "var(--c-primary)",
      }}
    >
      <Sparkles className="w-4 h-4" />
    </span>
  );
}

// Eslint helper : on garde PLANS importé pour cohérence si on étend la page
void PLANS;
