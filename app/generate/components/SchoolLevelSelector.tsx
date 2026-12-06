"use client";

import { useId } from "react";
import { GraduationCap, School } from "lucide-react";
import type { Filiere } from "@/lib/fiche/types";

/** Niveau scolaire simplifié envoyé comme `filiere` à l'API generate. */
export type SchoolTrack = "college" | "lycee" | "sup";

const TRACKS: {
  id: SchoolTrack;
  filiere: Filiere;
  label: string;
  desc: string;
  icon: typeof School;
}[] = [
  {
    id: "college",
    filiere: "college",
    label: "Collège",
    desc: "6e → 3e · Brevet, DS",
    icon: School,
  },
  {
    id: "lycee",
    filiere: "lycee",
    label: "Lycée",
    desc: "2nde → Terminale · Bac, DS",
    icon: GraduationCap,
  },
  {
    id: "sup",
    filiere: "general",
    label: "Études sup.",
    desc: "Licence, prépa, BTS, BUT…",
    icon: GraduationCap,
  },
];

function trackFromFiliere(f: Filiere): SchoolTrack {
  if (f === "college") return "college";
  if (f === "lycee") return "lycee";
  return "sup";
}

export default function SchoolLevelSelector({
  filiere,
  onChange,
}: {
  filiere: Filiere;
  onChange: (filiere: Filiere) => void;
}) {
  const labelId = useId();
  const track = trackFromFiliere(filiere);

  return (
    <div className="mb-6">
      <p id={labelId} className="text-sm font-semibold text-app mb-3">
        Ton niveau
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
      >
        {TRACKS.map(({ id, filiere: f, label, desc, icon: Icon }) => {
          const active = track === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-pressed={active}
              onClick={() => onChange(f)}
              className="rounded-xl border p-3 text-left transition-colors"
              style={{
                borderColor: active ? "var(--c-primary)" : "var(--c-border)",
                backgroundColor: active
                  ? "var(--c-primary-soft)"
                  : "var(--c-surface)",
              }}
            >
              <Icon
                className="w-4 h-4 mb-1"
                style={{
                  color: active ? "var(--c-primary)" : "var(--c-text-muted)",
                }}
              />
              <p className="text-sm font-semibold text-app">{label}</p>
              <p className="text-xs text-muted">{desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
