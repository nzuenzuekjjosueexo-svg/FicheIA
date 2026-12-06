"use client";

import { useId } from "react";
import type { ExamType, Filiere } from "@/lib/fiche/types";
import { isSchoolFiliere } from "@/lib/fiche/parse";
import {
  BookOpen,
  Mic,
  ListChecks,
  ScrollText,
  FileSearch,
  GraduationCap,
  Award,
  ClipboardList,
  MessageCircle,
} from "lucide-react";

const MODES_COMMON: {
  id: ExamType;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  { id: "general", label: "Révision", desc: "Fiche équilibrée", icon: BookOpen },
  { id: "qcm", label: "QCM", desc: "Choix multiples", icon: ListChecks },
  { id: "oral", label: "Oral", desc: "Soutenance / jury", icon: Mic },
];

const MODES_SCHOOL: {
  id: ExamType;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  { id: "controle", label: "Contrôle / DS", desc: "Devoir surveillé", icon: ClipboardList },
  { id: "brevet", label: "Brevet", desc: "DNB · collège", icon: Award },
  { id: "bac", label: "Bac", desc: "Épreuve finale", icon: GraduationCap },
  { id: "oral_fr", label: "Oral français", desc: "Exposé, entretien", icon: MessageCircle },
];

const MODES_SUP: {
  id: ExamType;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}[] = [
  { id: "partiel", label: "Partiel", desc: "Contrôle écrit", icon: ScrollText },
  { id: "dissertation", label: "Dissertation", desc: "Plan & argument", icon: GraduationCap },
  { id: "annales", label: "Annales", desc: "Sujet type examen", icon: FileSearch },
];

export default function ExamModeSelector({
  value,
  onChange,
  filiere = "general",
}: {
  value: ExamType;
  onChange: (v: ExamType) => void;
  filiere?: Filiere;
}) {
  const labelId = useId();
  const modes = isSchoolFiliere(filiere)
    ? [...MODES_COMMON, ...MODES_SCHOOL]
    : [...MODES_COMMON, ...MODES_SUP];

  return (
    <div className="mb-6">
      <p id={labelId} className="text-sm font-semibold text-app mb-3">
        Type d&apos;épreuve
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2"
      >
        {modes.map(({ id, label, desc, icon: Icon }) => {
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-pressed={active}
              onClick={() => onChange(id)}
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
