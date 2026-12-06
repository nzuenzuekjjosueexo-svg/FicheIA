"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Calendar,
  ChevronRight,
  Cpu,
  FileText,
  History,
  Inbox,
  ListChecks,
  Printer,
  Search,
  Sparkles,
} from "lucide-react";
import MarkdownLite from "@/app/components/MarkdownLite";
import GenerateResultView from "@/app/generate/components/GenerateResultView";
import { contentToGenerateResponse } from "@/lib/fiche/from-content";
import type { HistoryRow } from "./page";

type SortKey = "recent" | "oldest" | "title";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function HistoryClient({
  rows,
  contentAvailable,
}: {
  rows: HistoryRow[];
  contentAvailable: boolean;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) =>
      q ? r.title.toLowerCase().includes(q) : true
    );
    if (sort === "recent") {
      return list.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    if (sort === "oldest") {
      return list.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }
    return list.sort((a, b) =>
      a.title.localeCompare(b.title, "fr", { sensitivity: "base" })
    );
  }, [rows, query, sort]);

  const opened = useMemo(
    () => (openId ? rows.find((r) => r.id === openId) || null : null),
    [openId, rows]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-app inline-flex items-center gap-2">
            <History
              className="w-7 h-7"
              style={{ color: "var(--c-primary)" }}
            />
            Historique
          </h1>
          <p className="text-muted mt-1">
            Toutes les fiches que tu as générées avec FicheIA.
          </p>
        </div>
        <Link
          href="/generate"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-shadow"
        >
          <Sparkles className="w-4 h-4" /> Nouvelle fiche
        </Link>
      </div>

      {!contentAvailable && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold">Migration Supabase requise</p>
            <p className="mt-1">
              Les fiches générées avant la mise à jour ne contiennent que le
              titre. Exécute{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100">
                supabase/migrations/003_generations_content.sql
              </code>{" "}
              dans le SQL Editor pour stocker tout le contenu et pouvoir le
              rouvrir.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
            style={{ color: "var(--c-text-soft)" }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par titre…"
            className="w-full rounded-xl border bg-surface pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 transition-colors"
            style={{
              borderColor: "var(--c-border-strong)",
              color: "var(--c-text)",
            }}
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="rounded-xl border bg-surface px-3 py-2.5 text-sm focus:outline-none focus:ring-2 transition-colors"
          style={{
            borderColor: "var(--c-border-strong)",
            color: "var(--c-text)",
          }}
        >
          <option value="recent">Plus récentes</option>
          <option value="oldest">Plus anciennes</option>
          <option value="title">Titre (A → Z)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState query={query} />
      ) : (
        <motion.ul
          className="space-y-3"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.05 } },
          }}
        >
          {filtered.map((row) => {
            const hasContent = !!row.content?.fiche;
            return (
              <motion.li
                key={row.id}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
                }}
              >
                <motion.button
                  onClick={() => hasContent && setOpenId(row.id)}
                  whileHover={hasContent ? { x: 4 } : undefined}
                  disabled={!hasContent}
                  className="w-full rounded-2xl border bg-surface p-4 sm:p-5 flex items-center gap-4 text-left transition-colors hover:bg-surface-2 disabled:opacity-70 disabled:cursor-default"
                  style={{ borderColor: "var(--c-border)" }}
                >
                  <span
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-primary-br text-white shadow-md flex-shrink-0"
                  >
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-app truncate">
                      {row.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(row.created_at)}
                      </span>
                      {row.model_used && (
                        <span className="inline-flex items-center gap-1">
                          <Cpu className="w-3 h-3" />
                          {prettyModelLabel(row.model_used)}
                        </span>
                      )}
                      {row.content?.flashcards && (
                        <span className="inline-flex items-center gap-1">
                          <Brain className="w-3 h-3" />
                          {row.content.flashcards.length} flashcards
                        </span>
                      )}
                      {row.content?.quiz && (
                        <span className="inline-flex items-center gap-1">
                          <ListChecks className="w-3 h-3" />
                          {row.content.quiz.length} QCM
                        </span>
                      )}
                      {!hasContent && (
                        <span className="italic text-soft">
                          (contenu non sauvegardé)
                        </span>
                      )}
                    </div>
                  </div>
                  {hasContent && (
                    <ChevronRight
                      className="w-5 h-5 flex-shrink-0"
                      style={{ color: "var(--c-text-soft)" }}
                    />
                  )}
                </motion.button>
              </motion.li>
            );
          })}
        </motion.ul>
      )}

      <AnimatePresence>
        {opened && <FicheModal row={opened} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </div>
  );
}

function EmptyState({ query }: { query: string }) {
  if (query.trim()) {
    return (
      <div
        className="rounded-2xl border bg-surface p-10 text-center"
        style={{ borderColor: "var(--c-border)" }}
      >
        <Search
          className="w-10 h-10 mx-auto mb-3"
          style={{ color: "var(--c-text-soft)" }}
        />
        <p className="font-semibold text-app">Aucun résultat</p>
        <p className="text-sm text-muted mt-1">
          Aucune fiche ne correspond à « {query} ».
        </p>
      </div>
    );
  }
  return (
    <div
      className="rounded-2xl border bg-surface p-10 text-center"
      style={{ borderColor: "var(--c-border)" }}
    >
      <Inbox
        className="w-12 h-12 mx-auto mb-3"
        style={{ color: "var(--c-text-soft)" }}
      />
      <p className="font-semibold text-app">Pas encore de fiche</p>
      <p className="text-sm text-muted mt-1">
        Génère ta première fiche pour la retrouver ici.
      </p>
      <Link
        href="/generate"
        className="inline-flex mt-5 items-center gap-2 rounded-full bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-shadow"
      >
        <Sparkles className="w-4 h-4" /> Générer ma première fiche
      </Link>
    </div>
  );
}

function FicheModal({
  row,
  onClose,
}: {
  row: HistoryRow;
  onClose: () => void;
}) {
  const full = contentToGenerateResponse(row.title, row.content);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 p-4 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: "rgba(0,0,0,0.55)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="max-w-4xl mx-auto rounded-2xl border bg-app shadow-2xl p-6 sm:p-8"
        style={{ borderColor: "var(--c-border)" }}
      >
        <button
          type="button"
          onClick={onClose}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium no-print"
          style={{ color: "var(--c-primary)" }}
        >
          <ArrowLeft className="w-4 h-4" /> Fermer
        </button>
        {full ? (
          <GenerateResultView
            result={{
              ...full,
              model_label: row.model_used
                ? prettyModelLabel(row.model_used)
                : undefined,
              model_used: row.model_used || undefined,
            }}
            generationId={row.id}
            onReset={onClose}
          />
        ) : (
          <p className="text-muted">Contenu non disponible.</p>
        )}
      </motion.div>
    </motion.div>
  );
}

function prettyModelLabel(model: string): string {
  if (model.includes("opus")) return "Claude Opus";
  if (model.includes("sonnet")) return "Claude Sonnet";
  if (model.includes("haiku")) return "Claude Haiku";
  return model;
}
