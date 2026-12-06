"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Check,
  FilePlus,
  History,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import MarkdownLite from "@/app/components/MarkdownLite";
import GuestSaveBanner from "@/app/components/GuestSaveBanner";

type Generation = { id: string; title: string; created_at: string };
type ManualFiche = { id: string; title: string; updated_at: string };
type Flashcard = { question: string; answer: string };

type Props = {
  generations: Generation[];
  manualFiches: ManualFiche[];
  setupRequired: boolean;
  guestMode?: boolean;
};

const STARTER_TEMPLATE = `## Introduction

Une phrase pour situer le sujet.

## Points clés

- **Concept 1** — courte explication
- **Concept 2** — courte explication
- **Concept 3** — courte explication

## À retenir

Le truc à ne surtout pas oublier le jour J.
`;

const GUEST_REDACTION_KEY = "ficheia:guest-redaction";

type GuestRedactionDraft = {
  title: string;
  content: string;
  flashcards: Flashcard[];
};

export default function RedactionEditor({
  generations,
  manualFiches,
  setupRequired,
  guestMode = false,
}: Props) {
  const [title, setTitle] = useState("Nouvelle fiche");
  const [content, setContent] = useState(STARTER_TEMPLATE);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([
    { question: "", answer: "" },
  ]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [previewOnMobile, setPreviewOnMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    if (!guestMode) return;
    try {
      const raw = sessionStorage.getItem(GUEST_REDACTION_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as GuestRedactionDraft;
      if (draft.title) setTitle(draft.title);
      if (draft.content) setContent(draft.content);
      if (draft.flashcards?.length) setFlashcards(draft.flashcards);
    } catch {
      /* ignore */
    }
  }, [guestMode]);

  useEffect(() => {
    if (!guestMode) return;
    try {
      const draft: GuestRedactionDraft = { title, content, flashcards };
      sessionStorage.setItem(GUEST_REDACTION_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [guestMode, title, content, flashcards]);

  const resetEditor = () => {
    setCurrentId(null);
    setTitle("Nouvelle fiche");
    setContent(STARTER_TEMPLATE);
    setFlashcards([{ question: "", answer: "" }]);
    setSavedAt(null);
    setError(null);
    if (guestMode) {
      try {
        sessionStorage.removeItem(GUEST_REDACTION_KEY);
      } catch {
        /* ignore */
      }
    }
  };

  // Charge une fiche manuelle existante depuis Supabase
  const loadManual = async (id: string) => {
    setError(null);
    const { data, error } = await supabase
      .from("manual_fiches")
      .select("id, title, content_md, flashcards")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) {
      setError(error?.message || "Impossible de charger cette fiche.");
      return;
    }
    setCurrentId(data.id as string);
    setTitle((data.title as string) || "Sans titre");
    setContent((data.content_md as string) || "");
    const fc = (data.flashcards as Flashcard[] | null) || [];
    setFlashcards(fc.length > 0 ? fc : [{ question: "", answer: "" }]);
    setSavedAt(new Date());
  };

  // Charge une génération IA (titre uniquement → on pré-remplit la zone)
  const loadFromGeneration = async (g: Generation) => {
    resetEditor();
    setTitle(g.title);
    setContent(
      `# ${g.title}\n\n${STARTER_TEMPLATE}\n\n_Fiche dérivée d'une génération du ${new Date(g.created_at).toLocaleDateString("fr-FR")}._`
    );
  };

  const handleSave = async () => {
    if (guestMode) return;
    setError(null);
    setSaving(true);
    try {
      const cleanFlashcards = flashcards.filter(
        (f) => f.question.trim() || f.answer.trim()
      );
      const res = await fetch("/api/manual-fiches/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentId,
          title: title.trim() || "Sans titre",
          content_md: content,
          flashcards: cleanFlashcards,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
      if (data.id) setCurrentId(data.id);
      setSavedAt(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue.");
    } finally {
      setSaving(false);
    }
  };

  // Auto-save toutes les 30 s s'il y a déjà un id (édition d'une fiche existante)
  useEffect(() => {
    if (!currentId || guestMode) return;
    const t = setInterval(() => {
      void handleSave();
    }, 30_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, title, content, flashcards]);

  if (setupRequired) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 flex gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-amber-900">
              Migration Supabase requise
            </h2>
            <p className="text-amber-800 mt-2 text-sm">
              La table <code>manual_fiches</code> n&apos;existe pas encore.
              Ouvre <strong>Supabase → SQL Editor</strong> et exécute le
              fichier{" "}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">
                supabase/migrations/002_manual_fiches.sql
              </code>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {guestMode && (
        <div className="mb-6">
          <GuestSaveBanner next="/redaction" />
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-app">Rédaction</h1>
          <p className="text-muted mt-1">
            Écris ta fiche à la main ou à partir d&apos;une fiche IA déjà
            générée.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Picker
            label="Repartir d'une génération IA"
            icon={Sparkles}
            options={generations.map((g) => ({
              id: g.id,
              label: g.title,
              hint: new Date(g.created_at).toLocaleDateString("fr-FR"),
            }))}
            onPick={(id) => {
              const g = generations.find((x) => x.id === id);
              if (g) void loadFromGeneration(g);
            }}
            emptyHint="Aucune fiche IA encore générée."
          />
          <Picker
            label="Mes rédactions"
            icon={History}
            options={manualFiches.map((m) => ({
              id: m.id,
              label: m.title,
              hint: new Date(m.updated_at).toLocaleDateString("fr-FR"),
            }))}
            onPick={(id) => void loadManual(id)}
            emptyHint="Aucune fiche manuelle enregistrée."
          />
          <button
            onClick={resetEditor}
            className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium hover:bg-surface-2 transition-colors"
            style={{ borderColor: "var(--c-border-strong)" }}
          >
            <FilePlus className="w-4 h-4" /> Nouvelle fiche
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Toggle desktop / mobile */}
      <div className="lg:hidden mb-4 flex gap-1 rounded-xl p-1 bg-surface-2">
        <button
          onClick={() => setPreviewOnMobile(false)}
          className="flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
          style={{
            backgroundColor: !previewOnMobile ? "var(--c-surface)" : "transparent",
            color: !previewOnMobile ? "var(--c-primary)" : "var(--c-text-muted)",
          }}
        >
          Éditer
        </button>
        <button
          onClick={() => setPreviewOnMobile(true)}
          className="flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
          style={{
            backgroundColor: previewOnMobile ? "var(--c-surface)" : "transparent",
            color: previewOnMobile ? "var(--c-primary)" : "var(--c-text-muted)",
          }}
        >
          Aperçu
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ----- Éditeur ----- */}
        <div className={`${previewOnMobile ? "hidden" : ""} lg:block space-y-4`}>
          <label className="block">
            <span className="text-sm font-medium text-app">Titre</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border bg-surface px-3 py-2.5 text-base font-semibold focus:outline-none focus:ring-2 transition-colors"
              style={{
                borderColor: "var(--c-border)",
                color: "var(--c-text)",
              }}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-app">Contenu (Markdown)</span>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              spellCheck={true}
              className="mt-1 w-full rounded-xl border bg-surface px-3 py-2.5 text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 transition-colors resize-y"
              style={{
                borderColor: "var(--c-border)",
                color: "var(--c-text)",
              }}
            />
            <p className="mt-1 text-xs text-soft">
              Astuce : utilise <code>##</code>, <code>###</code> pour les titres,{" "}
              <code>- </code> pour les listes, <code>**gras**</code> pour
              insister.
            </p>
          </label>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-app">
                Flashcards ({flashcards.filter(f=>f.question||f.answer).length})
              </span>
              <button
                onClick={() =>
                  setFlashcards((cards) => [
                    ...cards,
                    { question: "", answer: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                style={{ color: "var(--c-primary)" }}
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter
              </button>
            </div>
            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {flashcards.map((card, i) => (
                  <motion.div
                    key={i}
                    layout
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl border bg-surface p-3 grid grid-cols-1 sm:grid-cols-2 gap-2"
                    style={{ borderColor: "var(--c-border)" }}
                  >
                    <input
                      placeholder="Question"
                      value={card.question}
                      onChange={(e) =>
                        setFlashcards((cards) =>
                          cards.map((c, j) =>
                            j === i ? { ...c, question: e.target.value } : c
                          )
                        )
                      }
                      className="rounded-lg border bg-app px-2.5 py-2 text-sm focus:outline-none focus:ring-2"
                      style={{ borderColor: "var(--c-border)" }}
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Réponse"
                        value={card.answer}
                        onChange={(e) =>
                          setFlashcards((cards) =>
                            cards.map((c, j) =>
                              j === i ? { ...c, answer: e.target.value } : c
                            )
                          )
                        }
                        className="flex-1 rounded-lg border bg-app px-2.5 py-2 text-sm focus:outline-none focus:ring-2"
                        style={{ borderColor: "var(--c-border)" }}
                      />
                      <button
                        onClick={() =>
                          setFlashcards((cards) =>
                            cards.length > 1 ? cards.filter((_, j) => j !== i) : cards
                          )
                        }
                        className="p-2 rounded-lg text-soft hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Supprimer cette flashcard"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || guestMode}
              title={
                guestMode
                  ? "Connexion requise pour sauvegarder sur ton compte"
                  : undefined
              }
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-60 transition-all"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sauvegarde…
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Sauvegarder
                </>
              )}
            </button>
            {guestMode ? (
              <p className="text-sm text-muted">
                Connexion requise pour sauvegarder.{" "}
                <Link
                  href="/login?next=/redaction"
                  className="font-semibold underline"
                  style={{ color: "var(--c-primary)" }}
                >
                  Créer un compte gratuit
                </Link>
              </p>
            ) : (
              savedAt &&
              !saving && (
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Sauvegardé à {savedAt.toLocaleTimeString("fr-FR")}
                </span>
              )
            )}
          </div>
        </div>

        {/* ----- Aperçu ----- */}
        <div className={`${previewOnMobile ? "" : "hidden"} lg:block`}>
          <div
            className="rounded-2xl border bg-surface p-6 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto"
            style={{ borderColor: "var(--c-border)" }}
          >
            <p className="text-xs uppercase tracking-wider text-soft font-semibold mb-3">
              Aperçu en direct
            </p>
            <h2 className="text-2xl font-bold text-app mb-4">{title || "Sans titre"}</h2>
            <div className="text-app leading-relaxed">
              <MarkdownLite source={content} />
            </div>
            {flashcards.some((f) => f.question || f.answer) && (
              <div className="mt-6 pt-6 border-t" style={{ borderColor: "var(--c-border)" }}>
                <p className="text-xs uppercase tracking-wider text-soft font-semibold mb-3">
                  Flashcards
                </p>
                <ul className="space-y-2">
                  {flashcards
                    .filter((f) => f.question || f.answer)
                    .map((f, i) => (
                      <li
                        key={i}
                        className="rounded-lg bg-surface-2 p-3 text-sm"
                      >
                        <p className="font-semibold text-app">
                          Q : {f.question || <em className="text-soft">vide</em>}
                        </p>
                        <p className="text-muted mt-1">
                          R : {f.answer || <em className="text-soft">vide</em>}
                        </p>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------- Dropdown picker ----------------- */

function Picker({
  label,
  icon: Icon,
  options,
  onPick,
  emptyHint,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  options: { id: string; label: string; hint?: string }[];
  onPick: (id: string) => void;
  emptyHint: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium hover:bg-surface-2 transition-colors"
        style={{ borderColor: "var(--c-border-strong)" }}
      >
        <Icon className="w-4 h-4" /> {label}
      </button>
      {open && (
        <div
          className="absolute right-0 mt-1 w-72 rounded-xl border bg-surface shadow-xl z-30 py-1 max-h-80 overflow-y-auto"
          style={{ borderColor: "var(--c-border)" }}
        >
          {options.length === 0 ? (
            <p className="px-3 py-3 text-xs text-soft">{emptyHint}</p>
          ) : (
            options.map((opt) => (
              <button
                key={opt.id}
                onMouseDown={() => onPick(opt.id)}
                className="w-full text-left px-3 py-2 hover:bg-surface-2 transition-colors"
              >
                <p className="text-sm font-medium text-app truncate">
                  {opt.label}
                </p>
                {opt.hint && (
                  <p className="text-xs text-soft mt-0.5">{opt.hint}</p>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
