"use client";

import type { AdminStats } from "../types";

type User = AdminStats["recent_users"][number];

const PLAN_LABEL: Record<User["plan"], { label: string; classes: string }> = {
  free: {
    label: "Gratuit",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
  student: {
    label: "Étudiant",
    classes: "bg-violet-100 text-violet-700 border-violet-200",
  },
  premium: {
    label: "Premium",
    classes: "bg-amber-100 text-amber-700 border-amber-200",
  },
};

/**
 * Tableau des derniers inscrits, déjà triés du plus récent au plus ancien
 * par la fonction `admin_stats()` (LIMIT 20 côté SQL).
 */
export default function RecentUsersTable({ users }: { users: User[] }) {
  if (users.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 text-sm">
        Aucun utilisateur pour l&apos;instant. Les premiers inscrits
        apparaîtront ici en temps réel.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <th className="px-6 py-3 font-semibold">Email</th>
            <th className="px-6 py-3 font-semibold">Inscription</th>
            <th className="px-6 py-3 font-semibold">Plan</th>
            <th className="px-6 py-3 font-semibold text-right">
              Fiches générées
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const plan = PLAN_LABEL[u.plan] ?? PLAN_LABEL.free;
            return (
              <tr
                key={u.id}
                className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors"
              >
                <td className="px-6 py-3 font-medium text-slate-900 truncate max-w-[280px]">
                  {u.email || (
                    <span className="text-slate-400 italic">(sans email)</span>
                  )}
                </td>
                <td className="px-6 py-3 text-slate-600">
                  {formatDate(u.created_at)}
                </td>
                <td className="px-6 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${plan.classes}`}
                  >
                    {plan.label}
                  </span>
                </td>
                <td className="px-6 py-3 text-right font-medium text-slate-900 tabular-nums">
                  {u.generations_count}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  if (sameDay) {
    return `Aujourd'hui · ${d.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
