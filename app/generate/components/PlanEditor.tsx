"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Pencil,
  Sparkles,
} from "lucide-react";
import type { PlanSection } from "@/lib/generate/types";

type Props = {
  title: string;
  sections: PlanSection[];
  loading?: boolean;
  onChange: (title: string, sections: PlanSection[]) => void;
  onGenerate: () => void;
  onBack?: () => void;
};

export default function PlanEditor({
  title,
  sections,
  loading = false,
  onChange,
  onGenerate,
  onBack,
}: Props) {
  const [courseTitle, setCourseTitle] = useState(title);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    setCourseTitle(title);
  }, [title]);

  const enabledCount = sections.filter((s) => s.enabled).length;

  const updateSections = (next: PlanSection[]) => {
    onChange(courseTitle, next);
  };

  const toggle = (id: string) => {
    updateSections(
      sections.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      )
    );
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= sections.length) return;
    const copy = [...sections];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    updateSections(copy);
  };

  const updateHeading = (id: string, heading: string) => {
    updateSections(
      sections.map((s) => (s.id === id ? { ...s, heading } : s))
    );
  };

  return (
    <div
      className="rounded-2xl border bg-surface p-6 sm:p-8 shadow-sm"
      style={{ borderColor: "var(--c-border)" }}
    >
      <div className="flex items-start gap-3 mb-6">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            backgroundColor: "var(--c-primary-soft)",
            color: "var(--c-primary)",
          }}
        >
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-app">Valide ton plan</h2>
          <p className="text-sm text-muted mt-1">
            Réorganise, désactive ou renomme les sections avant la génération
            complète.
          </p>
        </div>
      </div>

      <label className="block text-sm font-medium text-app mb-1">
        Titre du cours
      </label>
      <input
        type="text"
        value={courseTitle}
        onChange={(e) => {
          setCourseTitle(e.target.value);
          onChange(e.target.value, sections);
        }}
        className="w-full rounded-xl border px-4 py-2.5 text-app mb-6 bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-primary)]"
        style={{ borderColor: "var(--c-border-strong)" }}
      />

      <ul className="space-y-2 mb-6">
        {sections.map((section, index) => (
          <li
            key={section.id}
            className="rounded-xl border p-3 sm:p-4 transition-opacity"
            style={{
              borderColor: section.enabled
                ? "var(--c-border)"
                : "var(--c-border)",
              opacity: section.enabled ? 1 : 0.55,
              backgroundColor: section.enabled
                ? "var(--c-surface)"
                : "var(--c-surface-2)",
            }}
          >
            <div className="flex items-start gap-2 sm:gap-3">
              <GripVertical
                className="w-4 h-4 text-soft flex-shrink-0 mt-1 hidden sm:block"
                aria-hidden
              />
              <input
                type="checkbox"
                checked={section.enabled}
                onChange={() => toggle(section.id)}
                className="mt-1 rounded border"
                style={{ accentColor: "var(--c-primary)" }}
                aria-label={`Inclure la section ${section.heading}`}
              />
              <div className="flex-1 min-w-0">
                {editingId === section.id ? (
                  <input
                    type="text"
                    value={section.heading}
                    onChange={(e) =>
                      updateHeading(section.id, e.target.value)
                    }
                    onBlur={() => setEditingId(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingId(null);
                    }}
                    autoFocus
                    className="w-full rounded-lg border px-2 py-1 text-sm font-semibold text-app bg-surface"
                    style={{ borderColor: "var(--c-primary)" }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingId(section.id)}
                    className="text-left font-semibold text-app text-sm sm:text-base flex items-center gap-1.5 group"
                  >
                    {section.heading}
                    <Pencil className="w-3.5 h-3.5 text-soft opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
                {section.summary && (
                  <p className="text-xs text-muted mt-0.5 line-clamp-2">
                    {section.summary}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-0.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="p-1 rounded hover:bg-surface-2 disabled:opacity-30"
                  aria-label="Monter"
                >
                  <ChevronUp className="w-4 h-4 text-muted" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === sections.length - 1}
                  className="p-1 rounded hover:bg-surface-2 disabled:opacity-30"
                  aria-label="Descendre"
                >
                  <ChevronDown className="w-4 h-4 text-muted" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={onGenerate}
          disabled={loading || enabledCount < 1}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-8 py-3.5 text-base font-semibold text-white shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? "Génération…" : "Générer la fiche"}
        </button>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-full border px-6 py-3.5 text-sm font-medium text-app hover:bg-surface-2 transition-colors disabled:opacity-50"
            style={{ borderColor: "var(--c-border-strong)" }}
          >
            Changer de fichier
          </button>
        )}
      </div>

      {enabledCount < 1 && (
        <p className="text-xs text-red-600 mt-2">
          Active au moins une section pour continuer.
        </p>
      )}
    </div>
  );
}
