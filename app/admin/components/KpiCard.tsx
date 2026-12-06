"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Accent =
  | "violet"
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "indigo";

const ACCENT_CLASSES: Record<Accent, string> = {
  violet: "from-violet-500 to-violet-700",
  blue: "from-blue-500 to-blue-700",
  emerald: "from-emerald-500 to-emerald-700",
  amber: "from-amber-500 to-amber-700",
  rose: "from-rose-500 to-rose-700",
  indigo: "from-indigo-500 to-indigo-700",
};

type Props = {
  icon: LucideIcon;
  label: string;
  value: string;
  accent: Accent;
  hint?: ReactNode;
  /** Index utilisé pour le délai d'apparition (staggered). */
  index?: number;
};

/**
 * Carte KPI (un chiffre + un libellé + une icône colorée).
 * Style cohérent avec le reste de l'app : rounded-2xl, ombre douce,
 * petite bande de couleur via un dégradé sur l'icône.
 * Apparition échelonnée via framer-motion (50ms entre chaque carte).
 */
export default function KpiCard({
  icon: Icon,
  label,
  value,
  accent,
  hint,
  index = 0,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
      className="rounded-2xl border bg-surface p-5 shadow-sm hover:shadow-md transition-shadow"
      style={{ borderColor: "var(--c-border)" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-app">
            {value}
          </p>
        </div>
        <div
          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ACCENT_CLASSES[accent]} flex items-center justify-center text-white shadow-md`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {hint && <div className="mt-3">{hint}</div>}
    </motion.div>
  );
}
