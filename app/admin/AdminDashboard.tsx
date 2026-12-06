"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Users,
  UserPlus,
  CreditCard,
  TrendingUp,
  Sparkles,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Loader2,
  Activity,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import KpiCard from "./components/KpiCard";
import SignupsChart from "./components/SignupsChart";
import RecentUsersTable from "./components/RecentUsersTable";
import type { AdminStats } from "./types";

type Props = {
  initialStats: AdminStats | null;
  setupError: string | null;
  adminEmail: string;
};

/**
 * Tableau de bord admin (client). Charge les stats via la RPC `admin_stats`
 * et se rafraîchit automatiquement quand `profiles` ou `generations`
 * changent (insert / update / delete) grâce à Supabase Realtime.
 */
export default function AdminDashboard({
  initialStats,
  setupError,
  adminEmail,
}: Props) {
  const [stats, setStats] = useState<AdminStats | null>(initialStats);
  const [error, setError] = useState<string | null>(setupError);
  const [isPending, startTransition] = useTransition();
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // On crée le client Supabase une seule fois (mémoïsé).
  const supabase = useMemo(() => createClient(), []);

  // Fonction qui re-charge toutes les stats depuis le serveur.
  const refresh = useMemo(
    () => async () => {
      const { data, error: err } = await supabase.rpc("admin_stats");
      if (err) {
        setError(err.message);
        return;
      }
      setStats(data as AdminStats);
      setError(null);
      setLastUpdate(new Date());
    },
    [supabase]
  );

  // Abonnement Realtime : à chaque insert/update/delete sur profiles ou
  // generations, on re-fetch les stats. Simple et toujours à jour.
  useEffect(() => {
    const channel = supabase
      .channel("admin-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => startTransition(() => void refresh())
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "generations" },
        () => startTransition(() => void refresh())
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, refresh]);

  // Cas "setup pas terminé" : on affiche un guide pédagogique
  if (error && !stats) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-amber-900">
                Configuration de la base de données nécessaire
              </h2>
              <p className="text-amber-800 mt-2 text-sm">
                Le dashboard n&apos;arrive pas à charger les statistiques. Il
                te reste 2 petites étapes côté Supabase :
              </p>
              <ol className="mt-3 space-y-2 text-sm text-amber-900 list-decimal list-inside">
                <li>
                  Ouvre Supabase &rarr; <strong>SQL Editor</strong> et exécute
                  le fichier{" "}
                  <code className="bg-amber-100 px-1.5 py-0.5 rounded">
                    supabase/migrations/001_initial_schema.sql
                  </code>
                </li>
                <li>
                  Toujours dans le SQL Editor, exécute cette commande en
                  remplaçant par ton email&nbsp;:
                  <pre className="mt-2 bg-amber-100 rounded-lg p-3 text-xs overflow-x-auto">
                    {`update public.app_config\n   set value = '${adminEmail}'\n where key = 'admin_email';`}
                  </pre>
                </li>
              </ol>
              <p className="text-amber-800 mt-4 text-xs">
                Détail technique&nbsp;:{" "}
                <code className="bg-amber-100 px-1 rounded">{error}</code>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Cas normal : on affiche le dashboard
  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
        <div>
          <p className="text-sm font-medium text-violet-600 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Dashboard admin
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-1">
            Vue d&apos;ensemble de FicheIA
          </h1>
          <p className="text-slate-600 mt-1 text-sm">
            Suivi en temps réel des utilisateurs, des revenus et des fiches
            générées.
          </p>
        </div>
        <LiveStatus isPending={isPending} lastUpdate={lastUpdate} />
      </header>

      {stats ? (
        <>
          <KpiGrid stats={stats} />

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Inscriptions — 30 derniers jours
                  </h2>
                  <p className="text-sm text-slate-500">
                    Une barre = un jour. Survole pour voir le détail.
                  </p>
                </div>
                <Activity className="w-5 h-5 text-violet-500" />
              </div>
              <SignupsChart data={stats.signups_by_day} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-violet-50 to-blue-50 p-6 shadow-sm flex flex-col">
              <h2 className="text-lg font-bold text-slate-900">
                Ce mois-ci
              </h2>
              <p className="text-sm text-slate-600">
                Comparaison avec le mois précédent.
              </p>
              <MonthlyComparison stats={stats} />
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Derniers inscrits
                </h2>
                <p className="text-sm text-slate-500">
                  Les 20 utilisateurs les plus récents.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {stats.recent_users.length} affichés
              </span>
            </div>
            <RecentUsersTable users={stats.recent_users} />
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" /> Chargement des stats…
        </div>
      )}
    </div>
  );
}

function LiveStatus({
  isPending,
  lastUpdate,
}: {
  isPending: boolean;
  lastUpdate: Date;
}) {
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
      <span className="relative flex w-2 h-2">
        <span
          className={`absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 ${
            isPending ? "animate-ping" : ""
          }`}
        />
        <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
      </span>
      Temps réel · mis à jour {relativeTime(lastUpdate)}
    </div>
  );
}

function relativeTime(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 5) return "à l'instant";
  if (seconds < 60) return `il y a ${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `il y a ${hours} h`;
}

function KpiGrid({ stats }: { stats: AdminStats }) {
  const evolution = computeEvolution(
    stats.users_this_month,
    stats.users_last_month
  );
  const conversionRate =
    stats.total_users > 0
      ? (stats.paying_users / stats.total_users) * 100
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <KpiCard
        index={0}
        icon={Users}
        label="Utilisateurs total"
        value={stats.total_users.toLocaleString("fr-FR")}
        accent="violet"
      />
      <KpiCard
        index={1}
        icon={UserPlus}
        label="Inscrits ce mois-ci"
        value={stats.users_this_month.toLocaleString("fr-FR")}
        accent="blue"
        hint={
          evolution !== null ? (
            <EvolutionPill value={evolution} />
          ) : (
            <span className="text-xs text-muted">
              Pas encore de données du mois dernier
            </span>
          )
        }
      />
      <KpiCard
        index={2}
        icon={CreditCard}
        label="Utilisateurs payants"
        value={stats.paying_users.toLocaleString("fr-FR")}
        accent="emerald"
        hint={
          <span className="text-xs text-muted">
            sur {stats.total_users.toLocaleString("fr-FR")} total
          </span>
        }
      />
      <KpiCard
        index={3}
        icon={TrendingUp}
        label="MRR (revenus mensuels)"
        value={`${stats.mrr.toFixed(2).replace(".", ",")} €`}
        accent="amber"
      />
      <KpiCard
        index={4}
        icon={Sparkles}
        label="Taux de conversion"
        value={`${conversionRate.toFixed(1).replace(".", ",")} %`}
        accent="rose"
      />
      <KpiCard
        index={5}
        icon={FileText}
        label="Fiches générées"
        value={stats.total_generations.toLocaleString("fr-FR")}
        accent="indigo"
        hint={
          <span className="text-xs text-muted">
            {stats.generations_this_month.toLocaleString("fr-FR")} ce mois-ci
          </span>
        }
      />
    </div>
  );
}

function MonthlyComparison({ stats }: { stats: AdminStats }) {
  const evolution = computeEvolution(
    stats.users_this_month,
    stats.users_last_month
  );

  return (
    <div className="mt-4 space-y-4 flex-1">
      <Row
        label="Nouveaux utilisateurs"
        current={stats.users_this_month}
        previous={stats.users_last_month}
      />
      <Row
        label="Fiches générées"
        current={stats.generations_this_month}
        previous={null}
      />
      <div className="mt-4 pt-4 border-t border-violet-200/60">
        <p className="text-xs text-slate-600">Évolution des inscriptions</p>
        <div className="mt-1">
          {evolution !== null ? (
            <EvolutionPill value={evolution} big />
          ) : (
            <p className="text-sm text-slate-500">
              Aucune donnée pour le mois dernier.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  current,
  previous,
}: {
  label: string;
  current: number;
  previous: number | null;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-sm text-slate-700">{label}</span>
      <span className="font-semibold text-slate-900">
        {current.toLocaleString("fr-FR")}
        {previous !== null && (
          <span className="text-xs text-slate-500 font-normal ml-2">
            (vs {previous.toLocaleString("fr-FR")})
          </span>
        )}
      </span>
    </div>
  );
}

function EvolutionPill({ value, big }: { value: number; big?: boolean }) {
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
        positive
          ? "bg-emerald-100 text-emerald-700"
          : "bg-red-100 text-red-700"
      } ${big ? "text-sm px-3 py-1" : "text-xs"}`}
    >
      <Icon className={big ? "w-4 h-4" : "w-3 h-3"} />
      {positive ? "+" : ""}
      {value.toFixed(0)}% vs mois dernier
    </span>
  );
}

/**
 * Calcule l'évolution en %.
 * - Si le mois précédent est 0 et le mois actuel > 0 → +100
 * - Si les deux sont à 0 → null (rien à comparer)
 */
function computeEvolution(current: number, previous: number): number | null {
  if (previous === 0 && current === 0) return null;
  if (previous === 0) return 100;
  return ((current - previous) / previous) * 100;
}
