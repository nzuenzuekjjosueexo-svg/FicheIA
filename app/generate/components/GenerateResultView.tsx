"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Brain,
  ClipboardCopy,
  Cpu,
  Download,
  FileText,
  GitCompare,
  ListChecks,
  Loader2,
  Mic,
  Moon,
  Printer,
  RotateCw,
  Share2,
  Sparkles,
  Wand2,
  BookOpen,
  Volume2,
  Pause,
  Play,
  Square,
  Heart,
  Lightbulb,
  Smartphone,
} from "lucide-react";
import { isSchoolFiliere } from "@/lib/fiche/parse";
import type { Filiere } from "@/lib/fiche/types";
import MarkdownLite from "@/app/components/MarkdownLite";
import { usePlan } from "@/lib/usePlan";
import type { GenerateResponse, PedagogyMode } from "@/lib/fiche/types";
import TutorPanel from "./TutorPanel";
import { examTypeLabel } from "@/lib/fiche/prompts";

type TabId =
  | "fiche"
  | "flashcards"
  | "quiz"
  | "traps"
  | "oral"
  | "eveille"
  | "mindmap"
  | "tutor"
  | "reussir";

const PEDAGOGY_MODES: { id: PedagogyMode; label: string }[] = [
  { id: "storytelling", label: "Storytelling" },
  { id: "feynman", label: "Feynman" },
  { id: "counterexamples", label: "Contre-ex." },
  { id: "mindmap", label: "Mindmap" },
  { id: "bilingual", label: "Bilingue" },
  { id: "eveille", label: "Veille 24h" },
];

export default function GenerateResultView({
  result,
  onReset,
  generationId,
  isGuest = false,
}: {
  result: GenerateResponse & { deep_analysis?: boolean };
  onReset: () => void;
  generationId?: string;
  isGuest?: boolean;
}) {
  const [tab, setTab] = useState<TabId>("fiche");
  const { isPremium, isPaid } = usePlan();
  const [simpleFiche, setSimpleFiche] = useState<string | null>(null);
  const [showSimple, setShowSimple] = useState(false);
  const [simplifying, setSimplifying] = useState(false);
  const [variantFiche, setVariantFiche] = useState<string | null>(null);
  const [transforming, setTransforming] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [compare, setCompare] = useState<{ haiku: string; opus: string } | null>(null);
  const [comparing, setComparing] = useState(false);
  const [printExam, setPrintExam] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    text: string;
    variant: "error" | "info";
    loginHref?: string;
  } | null>(null);

  const currentFiche =
    variantFiche || (showSimple && simpleFiche ? simpleFiche : result.fiche);

  const handleToggleSimple = async () => {
    if (simpleFiche) {
      setShowSimple((s) => !s);
      setVariantFiche(null);
      return;
    }
    setSimplifying(true);
    try {
      const res = await fetch("/api/simplify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fiche: result.fiche }),
      });
      const data = (await res.json()) as { fiche?: string; error?: string };
      if (!res.ok || !data.fiche) throw new Error(data.error);
      setSimpleFiche(data.fiche);
      setShowSimple(true);
      setVariantFiche(null);
    } catch {
      /* ignore */
    } finally {
      setSimplifying(false);
    }
  };

  const runTransform = async (mode: PedagogyMode) => {
    setTransforming(true);
    setVariantFiche(null);
    try {
      const res = await fetch("/api/transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          fiche: result.fiche,
          title: result.title,
        }),
      });
      const data = (await res.json()) as { fiche?: string; error?: string };
      if (!res.ok) throw new Error(data.error);
      setVariantFiche(data.fiche || null);
      setShowSimple(false);
    } catch (e) {
      setActionMessage({
        text: e instanceof Error ? e.message : "Erreur",
        variant: "error",
      });
    } finally {
      setTransforming(false);
    }
  };

  const createShare = async () => {
    if (!generationId || isGuest) {
      setActionMessage({
        text: "Connecte-toi pour sauvegarder cette fiche et obtenir un lien de partage.",
        variant: "info",
        loginHref: "/login?next=/generate",
      });
      return;
    }
    setActionMessage(null);
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ generation_id: generationId, days: 7 }),
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok) {
      setActionMessage({
        text: data.error || "Impossible de créer le lien.",
        variant: "error",
      });
      return;
    }
    setShareUrl(data.url || null);
    if (data.url) navigator.clipboard.writeText(data.url);
    setActionMessage({
      text: "Lien de partage copié dans le presse-papiers.",
      variant: "info",
    });
  };

  const runCompare = async () => {
    if (!isPremium) return;
    setComparing(true);
    try {
      const res = await fetch("/api/compare-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: result.title,
          excerpt: result.fiche.slice(0, 1500),
        }),
      });
      const data = (await res.json()) as {
        haiku?: string;
        opus?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error);
      setCompare({ haiku: data.haiku || "", opus: data.opus || "" });
    } catch (e) {
      setActionMessage({
        text: e instanceof Error ? e.message : "Erreur",
        variant: "error",
      });
    } finally {
      setComparing(false);
    }
  };

  const hasReussir =
    (result.study_tips?.length || 0) +
      (result.psychological_support?.length || 0) +
      (result.tech_tips?.length || 0) >
    0;

  const tabs: { id: TabId; label: string; icon: typeof FileText }[] = [
    { id: "fiche", label: "Fiche", icon: FileText },
    {
      id: "flashcards",
      label: `Flashcards (${result.flashcards.length})`,
      icon: Brain,
    },
    { id: "quiz", label: `Quiz (${result.quiz.length})`, icon: ListChecks },
    ...(hasReussir
      ? [{ id: "reussir" as TabId, label: "Réussir", icon: Heart }]
      : []),
    { id: "traps", label: `Pièges (${result.traps?.length || 0})`, icon: AlertTriangle },
    { id: "oral", label: "Oral", icon: Mic },
    { id: "eveille", label: "Veille 24h", icon: Moon },
    { id: "mindmap", label: "Carte", icon: Sparkles },
    { id: "tutor", label: "Tuteur", icon: Brain },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={printExam ? "print-exam-mode" : ""}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-app">{result.title}</h1>
          <p className="text-muted mt-1">{result.summary}</p>
          {result.metadata && (
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span
                className="rounded-full px-2 py-0.5 font-medium"
                style={{
                  backgroundColor: "var(--c-primary-soft)",
                  color: "var(--c-primary)",
                }}
              >
                {examTypeLabel(result.metadata.exam_type)}
              </span>
              {result.deep_analysis && (
                <span className="rounded-full px-2 py-0.5 font-medium bg-amber-100 text-amber-800">
                  Analyse Opus
                </span>
              )}
              <span className="text-soft">
                {result.metadata.concepts_count} concepts ·{" "}
                {result.metadata.traps_count} pièges
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
            style={{ borderColor: "var(--c-border-strong)" }}
          >
            <Printer className="w-4 h-4" /> PDF
          </button>
          <button
            type="button"
            onClick={() => setPrintExam((p) => !p)}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
            style={{ borderColor: "var(--c-border-strong)" }}
            title="Mise en page compacte pour révision sans écran"
          >
            <Moon className="w-4 h-4" /> Mode examen
          </button>
          {(generationId || isGuest) && (
            <button
              type="button"
              onClick={createShare}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
              style={{ borderColor: "var(--c-border-strong)" }}
            >
              <Share2 className="w-4 h-4" /> Partager
            </button>
          )}
          <button type="button" onClick={onReset} className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium" style={{ borderColor: "var(--c-border-strong)" }}>
            <RotateCw className="w-4 h-4" /> Nouvelle
          </button>
        </div>
      </div>

      {actionMessage && (
        <ActionMessageBanner
          message={actionMessage}
          onDismiss={() => setActionMessage(null)}
        />
      )}

      {shareUrl && (
        <p className="text-xs text-muted mb-4 no-print flex items-center gap-1">
          <ClipboardCopy className="w-3 h-3" /> Lien copié : {shareUrl}
        </p>
      )}

      <div className="flex gap-2 border-b mb-6 overflow-x-auto no-print" style={{ borderColor: "var(--c-border)" }}>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap"
            style={{
              borderColor: tab === id ? "var(--c-primary)" : "transparent",
              color: tab === id ? "var(--c-primary)" : "var(--c-text-muted)",
            }}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "fiche" && (
        <div>
          <div className="flex flex-wrap gap-2 mb-3 no-print">
            <button type="button" onClick={handleToggleSimple} disabled={simplifying} className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold">
              {simplifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {showSimple ? "Originale" : "Mode simple"}
            </button>
            {isPaid &&
              PEDAGOGY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={transforming}
                  onClick={() => runTransform(m.id)}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
                  style={{ borderColor: "var(--c-border)" }}
                >
                  {m.label}
                </button>
              ))}
            {isPremium && (
              <button type="button" onClick={runCompare} disabled={comparing} className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium">
                <GitCompare className="w-3.5 h-3.5" /> Haiku vs Opus
              </button>
            )}
            <TtsButton text={`${result.title}. ${result.fiche.slice(0, 8000)}`} />
          </div>
          {compare && (
            <div className="grid sm:grid-cols-2 gap-3 mb-4 no-print text-sm">
              <div className="rounded-xl border p-3" style={{ borderColor: "var(--c-border)" }}>
                <p className="font-semibold text-xs text-muted mb-1">Haiku</p>
                <MarkdownLite source={compare.haiku} />
              </div>
              <div className="rounded-xl border-2 p-3" style={{ borderColor: "var(--c-primary)" }}>
                <p className="font-semibold text-xs mb-1" style={{ color: "var(--c-primary)" }}>Opus</p>
                <MarkdownLite source={compare.opus} />
              </div>
            </div>
          )}
          <div className="rounded-2xl border bg-surface p-8 print-area" style={{ borderColor: "var(--c-border)" }}>
            <MarkdownLite source={currentFiche} />
          </div>
          {result.grading_rubric?.length > 0 && (
            <div className="mt-6 rounded-2xl border p-6 no-print" style={{ borderColor: "var(--c-border)" }}>
              <h3 className="font-bold text-app mb-3">Grille — ce que le correcteur attend</h3>
              <ul className="space-y-2 text-sm">
                {result.grading_rubric.map((g, i) => (
                  <li key={i}>
                    <strong>{g.criterion}</strong> — {g.tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === "flashcards" && (
        <FlashcardsTab cards={result.flashcards} title={result.title} />
      )}
      {tab === "quiz" && (
        <AdaptiveQuizTab
          questions={result.quiz}
          fiche={result.fiche}
          generationId={generationId}
          filiere={result.metadata?.filiere}
        />
      )}
      {tab === "reussir" && hasReussir && (
        <ReussirTab
          studyTips={result.study_tips || []}
          psychTips={result.psychological_support || []}
          techTips={result.tech_tips || []}
        />
      )}
      {tab === "traps" && (
        <div className="space-y-4">
          {(result.traps || []).map((t, i) => (
            <div key={i} className="rounded-2xl border p-5 bg-surface" style={{ borderColor: "var(--c-border)" }}>
              <p className="font-bold text-app flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> {t.title}
              </p>
              <p className="text-sm text-red-700 mt-2">❌ {t.mistake}</p>
              <p className="text-sm text-green-800 mt-1">✅ {t.fix}</p>
            </div>
          ))}
        </div>
      )}
      {tab === "oral" && (
        <ul className="space-y-3">
          {(result.oral_questions || []).map((q, i) => (
            <li key={i} className="rounded-xl border p-4 text-app" style={{ borderColor: "var(--c-border)" }}>
              {i + 1}. {q}
            </li>
          ))}
        </ul>
      )}
      {tab === "eveille" && (
        <div className="rounded-2xl border bg-surface p-8" style={{ borderColor: "var(--c-border)" }}>
          <MarkdownLite source={result.eveille_fiche || "—"} />
        </div>
      )}
      {tab === "mindmap" && (
        <div className="rounded-2xl border bg-surface p-6 overflow-x-auto" style={{ borderColor: "var(--c-border)" }}>
          <pre className="text-xs text-muted whitespace-pre-wrap font-mono">
            {result.mindmap_mermaid || "Carte non générée."}
          </pre>
          <p className="text-xs text-soft mt-4 no-print">
            Copie le code Mermaid dans{" "}
            <a href="https://mermaid.live" target="_blank" rel="noreferrer" className="underline">
              mermaid.live
            </a>
          </p>
        </div>
      )}
      {tab === "tutor" && (
        <TutorPanel
          generationId={generationId}
          title={result.title}
          fiche={result.fiche}
          summary={result.summary}
        />
      )}

      {result.model_label && (
        <p className="mt-6 text-xs text-soft flex justify-center gap-1.5 no-print">
          <Cpu className="w-3 h-3" /> Généré avec {result.model_label}
        </p>
      )}
    </motion.div>
  );
}

function ReussirTab({
  studyTips,
  psychTips,
  techTips,
}: {
  studyTips: string[];
  psychTips: string[];
  techTips: string[];
}) {
  return (
    <div className="space-y-6 no-print">
      {studyTips.length > 0 && (
        <section
          className="rounded-2xl border p-6 bg-surface"
          style={{ borderColor: "var(--c-border)" }}
        >
          <h3 className="font-bold text-app flex items-center gap-2 mb-3">
            <Lightbulb className="w-5 h-5" style={{ color: "var(--c-primary)" }} />
            Méthode de révision
          </h3>
          <ul className="space-y-2 text-sm text-muted list-disc pl-5">
            {studyTips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}
      {psychTips.length > 0 && (
        <section
          className="rounded-2xl border p-6"
          style={{
            borderColor: "var(--c-primary)",
            backgroundColor: "var(--c-primary-soft)",
          }}
        >
          <h3 className="font-bold text-app flex items-center gap-2 mb-3">
            <Heart className="w-5 h-5" style={{ color: "var(--c-primary)" }} />
            Bien-être & confiance
          </h3>
          <ul className="space-y-2 text-sm text-app list-disc pl-5">
            {psychTips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-soft">
            Ces conseils ne remplacent pas un professionnel de santé si tu te sens
            dépassé·e.
          </p>
        </section>
      )}
      {techTips.length > 0 && (
        <section
          className="rounded-2xl border p-6 bg-surface"
          style={{ borderColor: "var(--c-border)" }}
        >
          <h3 className="font-bold text-app flex items-center gap-2 mb-3">
            <Smartphone className="w-5 h-5" style={{ color: "var(--c-primary)" }} />
            Outils & numérique
          </h3>
          <ul className="space-y-2 text-sm text-muted list-disc pl-5">
            {techTips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function quizEncouragement(
  score: number,
  total: number,
  filiere?: Filiere
): string {
  const ratio = total > 0 ? score / total : 0;
  if (isSchoolFiliere(filiere || "general")) {
    if (ratio >= 0.8) {
      return "Bravo ! Tu maîtrises bien ce cours — garde ce rythme avant l'épreuve 💪";
    }
    if (ratio >= 0.5) {
      return "Bon travail ! Repasse demain les questions ratées : tu progresses à chaque essai.";
    }
    return "C'est un bon départ. Relis la fiche 10 minutes, refais le quiz : chaque essai compte.";
  }
  if (ratio >= 0.8) return `${score}/${total} — très solide.`;
  if (ratio >= 0.5) return `${score}/${total} — repasse les notions en rouge.`;
  return `${score}/${total} — cible les lacunes avec le quiz adaptatif.`;
}

function ActionMessageBanner({
  message,
  onDismiss,
}: {
  message: { text: string; variant: "error" | "info"; loginHref?: string };
  onDismiss: () => void;
}) {
  const isError = message.variant === "error";
  return (
    <div
      className={`mb-4 rounded-xl border p-3 text-sm flex gap-3 no-print ${
        isError
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p>{message.text}</p>
        {message.loginHref && (
          <Link
            href={message.loginHref}
            className="font-semibold underline mt-1 inline-block"
          >
            Se connecter
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-xs opacity-70 hover:opacity-100 flex-shrink-0"
      >
        Fermer
      </button>
    </div>
  );
}

function FlashcardsTab({
  cards,
  title,
}: {
  cards: GenerateResponse["flashcards"];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (!cards.length) return <p className="text-muted text-center">Aucune flashcard.</p>;
  const card = cards[index];
  return (
    <div>
      <div
        onClick={() => setFlipped((f) => !f)}
        className="rounded-2xl border-2 p-12 min-h-[240px] flex items-center justify-center text-center cursor-pointer"
        style={{ borderColor: "var(--c-border)" }}
      >
        <p className="text-xl font-medium">{flipped ? card.answer : card.question}</p>
      </div>
      <div className="flex justify-between mt-4">
        <button type="button" onClick={() => { setFlipped(false); setIndex((i) => (i - 1 + cards.length) % cards.length); }}>←</button>
        <span className="text-sm text-muted">{index + 1}/{cards.length}</span>
        <button type="button" onClick={() => { setFlipped(false); setIndex((i) => (i + 1) % cards.length); }}>→</button>
      </div>
      <div className="mt-4 flex gap-2 no-print">
        <button type="button" onClick={() => downloadCards(cards, title, "tsv")} className="text-sm rounded-full bg-gradient-primary px-4 py-2 text-white font-semibold">
          <Download className="w-4 h-4 inline mr-1" /> Anki TSV
        </button>
        <button type="button" onClick={() => downloadCards(cards, title, "csv")} className="text-sm rounded-full border px-4 py-2">
          CSV
        </button>
      </div>
    </div>
  );
}

function downloadCards(
  cards: GenerateResponse["flashcards"],
  title: string,
  format: "tsv" | "csv"
) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "cards";
  const lines =
    format === "csv"
      ? ["Question,Réponse", ...cards.map((c) => `"${c.question.replace(/"/g, '""')}","${c.answer.replace(/"/g, '""')}"`)]
      : cards.map((c) => `${c.question.replace(/\t/g, " ")}\t${c.answer.replace(/\t/g, " ")}`);
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${slug}.${format}`;
  a.click();
}

function AdaptiveQuizTab({
  questions,
  fiche,
  generationId,
  filiere,
}: {
  questions: GenerateResponse["quiz"];
  fiche: string;
  generationId?: string;
  filiere?: Filiere;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null)
  );
  const [revealed, setRevealed] = useState(false);
  const [extra, setExtra] = useState<GenerateResponse["quiz"]>([]);
  const [loadingExtra, setLoadingExtra] = useState(false);
  const [weakHeat, setWeakHeat] = useState<Record<string, number>>({});
  const [adaptiveMsg, setAdaptiveMsg] = useState<string | null>(null);

  const allQ = [...questions, ...extra];
  const score = answers.reduce<number>(
    (acc, a, i) => acc + (a === allQ[i]?.correctIndex ? 1 : 0),
    0
  );

  const submit = async () => {
    setRevealed(true);
    const weak: string[] = [];
    allQ.forEach((q, i) => {
      if (answers[i] !== q.correctIndex && q.topic) weak.push(q.topic);
    });
    if (generationId && weak.length) {
      await fetch("/api/quiz/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generation_id: generationId,
          score,
          total: allQ.length,
          weak_topics: weak,
        }),
      });
      setWeakHeat((prev) => {
        const next = { ...prev };
        weak.forEach((t) => {
          next[t] = (next[t] || 0) + 1;
        });
        return next;
      });
    }
  };

  const loadAdaptive = async () => {
    const weak = Object.entries(weakHeat)
      .filter(([, n]) => n >= 1)
      .map(([t]) => t);
    if (!weak.length) {
      setAdaptiveMsg(
        "Réponds au quiz d'abord pour détecter tes lacunes."
      );
      return;
    }
    setAdaptiveMsg(null);
    setLoadingExtra(true);
    try {
      const res = await fetch("/api/quiz/adaptive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fiche, weak_topics: weak, count: 3 }),
      });
      const data = (await res.json()) as { quiz?: GenerateResponse["quiz"] };
      if (data.quiz?.length) {
        setExtra((e) => [...e, ...data.quiz!]);
        setAnswers((a) => [...a, ...data.quiz!.map(() => null)]);
        setRevealed(false);
      }
    } finally {
      setLoadingExtra(false);
    }
  };

  return (
    <div className="space-y-6">
      {adaptiveMsg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 no-print">
          {adaptiveMsg}
        </div>
      )}
      {Object.keys(weakHeat).length > 0 && (
        <div className="rounded-xl border p-4 no-print" style={{ borderColor: "var(--c-border)" }}>
          <p className="text-sm font-semibold text-app mb-2">Zones rouges</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(weakHeat).map(([t, n]) => (
              <span
                key={t}
                className="text-xs px-2 py-1 rounded-full"
                style={{
                  backgroundColor: n >= 2 ? "#fecaca" : "#fef3c7",
                  color: "#7f1d1d",
                }}
              >
                {t} ({n}×)
              </span>
            ))}
          </div>
        </div>
      )}
      {allQ.map((q, qi) => (
        <div key={qi} className="rounded-2xl border p-6 bg-surface" style={{ borderColor: "var(--c-border)" }}>
          <p className="font-semibold mb-3">{qi + 1}. {q.question}</p>
          <div className="space-y-2">
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                type="button"
                disabled={revealed}
                onClick={() => {
                  const n = [...answers];
                  n[qi] = oi;
                  setAnswers(n);
                }}
                className={`w-full text-left rounded-xl border p-3 text-sm ${
                  revealed && oi === q.correctIndex
                    ? "border-green-500 bg-green-50"
                    : revealed && answers[qi] === oi
                      ? "border-red-500 bg-red-50"
                      : ""
                }`}
                style={
                  !revealed && answers[qi] === oi
                    ? { borderColor: "var(--c-primary)", backgroundColor: "var(--c-primary-soft)" }
                    : { borderColor: "var(--c-border)" }
                }
              >
                {opt}
              </button>
            ))}
          </div>
          {revealed && <p className="mt-2 text-sm italic text-muted">💡 {q.explanation}</p>}
        </div>
      ))}
      {!revealed ? (
        <button
          type="button"
          onClick={submit}
          disabled={answers.some((a) => a === null)}
          className="w-full rounded-full bg-gradient-primary py-4 text-white font-semibold disabled:opacity-50"
        >
          Voir les résultats
        </button>
      ) : (
        <>
          <p
            className="text-center text-lg sm:text-xl font-bold px-4"
            style={{ color: "var(--c-primary)" }}
          >
            {quizEncouragement(score, allQ.length, filiere)}
          </p>
          <button
            type="button"
            onClick={loadAdaptive}
            disabled={loadingExtra}
            className="w-full rounded-full border py-3 text-sm font-semibold no-print"
            style={{ borderColor: "var(--c-primary)", color: "var(--c-primary)" }}
          >
            {loadingExtra ? <Loader2 className="w-4 h-4 animate-spin inline" /> : null}{" "}
            Quiz adaptatif sur mes lacunes
          </button>
        </>
      )}
    </div>
  );
}

function TtsButton({ text }: { text: string }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  if (!supported) return null;

  const start = () => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.slice(0, 5000));
    u.lang = "fr-FR";
    u.onend = () => setState("idle");
    window.speechSynthesis.speak(u);
    setState("playing");
  };

  return (
    <div className="inline-flex gap-1">
      {state === "idle" && (
        <button type="button" onClick={start} className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs">
          <Volume2 className="w-3.5 h-3.5" /> Écouter
        </button>
      )}
      {state === "playing" && (
        <>
          <button type="button" onClick={() => { window.speechSynthesis.pause(); setState("paused"); }} className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs">
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => { window.speechSynthesis.cancel(); setState("idle"); }} className="inline-flex p-1.5 rounded-full border">
            <Square className="w-3 h-3" />
          </button>
        </>
      )}
      {state === "paused" && (
        <button type="button" onClick={() => { window.speechSynthesis.resume(); setState("playing"); }} className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs">
          <Play className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
