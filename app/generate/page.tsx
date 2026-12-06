"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import {
  Upload,
  Loader2,
  FileText,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { usePlan } from "@/lib/usePlan";
import { track } from "@/lib/analytics";
import AgentLoadingOverlay, {
  type AgentPhase,
  type FileKind,
} from "@/app/generate/components/AgentLoadingOverlay";
import PlanEditor from "@/app/generate/components/PlanEditor";
import ExamModeSelector from "@/app/generate/components/ExamModeSelector";
import SchoolLevelSelector from "@/app/generate/components/SchoolLevelSelector";
import GenerateResultView from "@/app/generate/components/GenerateResultView";
import GuestSaveBanner from "@/app/components/GuestSaveBanner";
import type { OutlineResponse, PlanSection } from "@/lib/generate/types";
import type { ExamType, Filiere, GenerateResponse } from "@/lib/fiche/types";
import { isSchoolFiliere } from "@/lib/fiche/parse";

type QuotaError = {
  message: string;
  used?: number;
  limit?: number;
};

const FREE_QUOTA = 3;
const GUEST_DRAFT_KEY = "ficheia:guest-draft";

type GuestDraft = {
  result: GenerateResponse | null;
  planTitle: string;
  planSections: PlanSection[] | null;
  examType: ExamType;
  filiere: Filiere;
  generationId?: string;
};

function fileKindFromFile(file: File | null): FileKind {
  if (!file) return null;
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  ) {
    return "pdf";
  }
  return "image";
}

type ApiErrBody = {
  error?: string;
  code?: string;
  used?: number;
  limit?: number;
  requiresLogin?: boolean;
};

export default function GeneratePage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<QuotaError | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);

  const [overlayVisible, setOverlayVisible] = useState(false);
  const [agentPhase, setAgentPhase] = useState<AgentPhase>(null);
  const [modelLabel, setModelLabel] = useState<string | undefined>();
  const [pendingResult, setPendingResult] = useState<GenerateResponse | null>(
    null
  );

  const [planTitle, setPlanTitle] = useState("");
  const [planSections, setPlanSections] = useState<PlanSection[] | null>(null);
  const [examType, setExamType] = useState<ExamType>("general");
  const [filiere, setFiliere] = useState<Filiere>("general");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [generationId, setGenerationId] = useState<string | undefined>();

  // Compteur de fiches utilisées ce mois — affiché à droite pour les gratuits
  const { isFree, isPaid, isLoading: planLoading, userId } = usePlan();
  const [usedThisMonth, setUsedThisMonth] = useState<number | null>(null);

  useEffect(() => {
    const schoolOnly: ExamType[] = ["brevet", "bac", "controle", "oral_fr"];
    const supOnly: ExamType[] = ["partiel", "dissertation", "annales"];
    if (isSchoolFiliere(filiere) && supOnly.includes(examType)) {
      setExamType("controle");
    } else if (!isSchoolFiliere(filiere) && schoolOnly.includes(examType)) {
      setExamType("general");
    }
  }, [filiere, examType]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const f = params.get("folder");
    if (f) setFolderId(f);
  }, []);

  useEffect(() => {
    if (userId) {
      try {
        sessionStorage.removeItem(GUEST_DRAFT_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [userId]);

  useEffect(() => {
    if (planLoading || userId) return;
    try {
      const raw = sessionStorage.getItem(GUEST_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as GuestDraft;
      if (draft.result) setResult(draft.result);
      if (draft.planTitle) setPlanTitle(draft.planTitle);
      if (draft.planSections) setPlanSections(draft.planSections);
      if (draft.examType) setExamType(draft.examType);
      if (draft.filiere) setFiliere(draft.filiere);
      if (draft.generationId) setGenerationId(draft.generationId);
    } catch {
      /* ignore */
    }
  }, [planLoading, userId]);

  useEffect(() => {
    if (planLoading || userId) return;
    if (!result && !planSections) {
      try {
        sessionStorage.removeItem(GUEST_DRAFT_KEY);
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      const draft: GuestDraft = {
        result,
        planTitle,
        planSections,
        examType,
        filiere,
        generationId,
      };
      sessionStorage.setItem(GUEST_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [
    planLoading,
    userId,
    result,
    planTitle,
    planSections,
    examType,
    filiere,
    generationId,
  ]);

  useEffect(() => {
    if (!userId || !isFree) return;
    const supabase = createClient();
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);

    supabase
      .from("generations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", start.toISOString())
      .then(({ count }) => setUsedThisMonth(count ?? 0));
  }, [userId, isFree, result]);

  const onDrop = useCallback((accepted: File[]) => {
    setError(null);
    if (accepted.length > 0) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const clearOverlay = () => {
    setOverlayVisible(false);
    setAgentPhase(null);
    setModelLabel(undefined);
  };

  const handleApiError = (res: Response, errBody: ApiErrBody) => {
    if (res.status === 402 || errBody.code === "quota_exceeded") {
      setQuotaError({
        message: errBody.error || "Quota mensuel atteint.",
        used: errBody.used,
        limit: errBody.limit,
      });
      track("quota_reached", { limit: errBody.limit ?? 3 });
      return true;
    }
    return false;
  };

  const handleOutline = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setQuotaError(null);
    setResult(null);
    setPlanSections(null);
    setPendingResult(null);

    setOverlayVisible(true);
    setAgentPhase("extract");

    try {
      await new Promise((r) => setTimeout(r, 400));
      setAgentPhase("concepteur");

      const fd = new FormData();
      fd.append("file", file);
      fd.append("filiere", filiere);
      const res = await fetch("/api/generate/outline", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as ApiErrBody;
        if (handleApiError(res, errBody)) {
          clearOverlay();
          return;
        }
        throw new Error(errBody.error || `Erreur ${res.status}`);
      }

      const data = (await res.json()) as OutlineResponse & {
        model_label?: string;
      };
      setPlanTitle(data.title);
      setPlanSections(
        data.sections.map((s) => ({
          id: s.id,
          heading: s.heading,
          summary: s.summary,
          enabled: true,
        }))
      );
      if (data.model_label) setModelLabel(data.model_label);
      clearOverlay();
    } catch (e: unknown) {
      clearOverlay();
      setError(e instanceof Error ? e.message : "Une erreur s'est produite.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFull = async () => {
    if (!file || !planSections?.length) return;
    const enabled = planSections.filter((s) => s.enabled);
    if (enabled.length < 1) return;

    setLoading(true);
    setError(null);
    setQuotaError(null);
    setPendingResult(null);

    setOverlayVisible(true);
    setAgentPhase("designer");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("planTitle", planTitle);
      fd.append(
        "plan",
        JSON.stringify({
          title: planTitle,
          sections: enabled,
        })
      );
      fd.append("examType", examType);
      fd.append("filiere", filiere);
      if (folderId) fd.append("folderId", folderId);

      const res = await fetch("/api/generate", { method: "POST", body: fd });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as ApiErrBody;
        if (handleApiError(res, errBody)) {
          clearOverlay();
          return;
        }
        throw new Error(errBody.error || `Erreur ${res.status}`);
      }

      const data = (await res.json()) as GenerateResponse & {
        generation_id?: string;
        deep_analysis?: boolean;
      };
      if (data.model_label) setModelLabel(data.model_label);
      setGenerationId(data.generation_id);
      setPendingResult(data);
      setAgentPhase("celebration");
      track("fiche_generated", {
        model_used: data.model_used || "unknown",
        model_label: data.model_label || "unknown",
      });
    } catch (e: unknown) {
      clearOverlay();
      setError(e instanceof Error ? e.message : "Une erreur s'est produite.");
    } finally {
      setLoading(false);
    }
  };

  const onCelebrationDone = () => {
    if (pendingResult) setResult(pendingResult);
    setPendingResult(null);
    clearOverlay();
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setQuotaError(null);
    setPlanSections(null);
    setPlanTitle("");
    setPendingResult(null);
    setGenerationId(undefined);
    clearOverlay();
    if (!userId) {
      try {
        sessionStorage.removeItem(GUEST_DRAFT_KEY);
      } catch {
        /* ignore */
      }
    }
  };

  const showUpload = !result && !quotaError && !planSections;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <AgentLoadingOverlay
        visible={overlayVisible}
        phase={agentPhase}
        fileKind={fileKindFromFile(file)}
        modelLabel={modelLabel}
        onCelebrationDone={onCelebrationDone}
      />

      {quotaError && !result && (
        <QuotaBanner quota={quotaError} onClose={reset} />
      )}

      {planSections && !result && !quotaError && (
        <PlanEditor
          title={planTitle}
          sections={planSections}
          loading={loading}
          onChange={(t, sections) => {
            setPlanTitle(t);
            setPlanSections(sections);
          }}
          onGenerate={handleGenerateFull}
          onBack={reset}
        />
      )}

      {showUpload && (
        <div>
          {!planLoading && !userId && (
            <div className="mb-6">
              <GuestSaveBanner next="/generate" />
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-app">
                Génère ta fiche
              </h1>
              <p className="text-muted mt-1">
                Upload ton cours (PDF ou image), l&apos;IA s&apos;occupe du reste.
              </p>
            </div>
            {!planLoading && (
              <QuotaBadge
                isGuest={!userId}
                isFree={isFree}
                isPaid={isPaid}
                used={usedThisMonth}
                limit={FREE_QUOTA}
              />
            )}
          </div>

          <div
            {...getRootProps()}
            className="rounded-2xl border-2 border-dashed p-12 text-center transition-colors cursor-pointer"
            style={{
              borderColor: isDragActive
                ? "var(--c-primary)"
                : "var(--c-border-strong)",
              backgroundColor: isDragActive
                ? "var(--c-primary-soft)"
                : "var(--c-surface-2)",
            }}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto text-soft mb-4" />
            {file ? (
              <div>
                <p className="font-semibold text-app">{file.name}</p>
                <p className="text-sm text-muted mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} Mo
                </p>
                <p className="text-xs text-soft mt-2">
                  Clique à nouveau pour changer de fichier
                </p>
              </div>
            ) : isDragActive ? (
              <p className="font-medium" style={{ color: "var(--c-primary)" }}>
                Dépose le fichier ici…
              </p>
            ) : (
              <div>
                <p className="font-medium text-app">
                  Glisse ton fichier ici, ou clique pour parcourir
                </p>
                <p className="text-sm text-muted mt-1">
                  PDF, PNG, JPG, WEBP — jusqu&apos;à 10 Mo
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 flex gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <SchoolLevelSelector filiere={filiere} onChange={setFiliere} />
          <ExamModeSelector
            value={examType}
            onChange={setExamType}
            filiere={filiere}
          />

          <button
            onClick={handleOutline}
            disabled={!file || loading}
            className="mt-8 w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-8 py-4 text-base font-semibold text-white shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Analyse en cours…
              </>
            ) : (
              "Analyser et créer le plan"
            )}
          </button>

          <p className="mt-4 text-center text-xs text-soft">
            Étape 1 : plan éditable · la fiche complète consomme ton quota
            mensuel
          </p>
        </div>
      )}

      {result && (
        <>
          {!userId && (
            <div className="mb-6">
              <GuestSaveBanner next="/generate" compact />
            </div>
          )}
          <GenerateResultView
            result={result}
            onReset={reset}
            generationId={generationId}
            isGuest={!userId}
          />
        </>
      )}
    </div>
  );
}

/* -------------------- Composants UI -------------------- */

function QuotaBadge({
  isGuest,
  isFree,
  isPaid,
  used,
  limit,
}: {
  isGuest: boolean;
  isFree: boolean;
  isPaid: boolean;
  used: number | null;
  limit: number;
}) {
  if (isGuest) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border"
        style={{
          backgroundColor: "var(--c-surface)",
          borderColor: "var(--c-border)",
          color: "var(--c-text-muted)",
        }}
      >
        Mode invité · {limit} essais/mois · non sauvegardé
      </span>
    );
  }
  if (isPaid) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
        style={{
          backgroundColor: "var(--c-primary-soft)",
          color: "var(--c-primary)",
        }}
      >
        <Sparkles className="w-3.5 h-3.5" /> Fiches illimitées
      </span>
    );
  }
  if (!isFree || used === null) return null;
  const remaining = Math.max(0, limit - used);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border"
      style={{
        backgroundColor: "var(--c-surface)",
        borderColor: "var(--c-border)",
        color: "var(--c-text-muted)",
      }}
    >
      <FileText className="w-3.5 h-3.5" />
      {remaining > 0
        ? `${remaining} fiche${remaining > 1 ? "s" : ""} restante${remaining > 1 ? "s" : ""} ce mois`
        : "Plus de fiche gratuite ce mois"}
    </span>
  );
}

function QuotaBanner({
  quota,
  onClose,
}: {
  quota: QuotaError;
  onClose: () => void;
}) {
  return (
    <div
      className="rounded-3xl border bg-surface p-8 sm:p-12 shadow-sm text-center"
      style={{ borderColor: "var(--c-border)" }}
    >
      <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-primary-br flex items-center justify-center text-white shadow-lg mb-6">
        <Sparkles className="w-7 h-7" />
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold text-app">
        Tu es un&nbsp;vrai bûcheur !
      </h2>
      <p className="text-muted mt-3 max-w-xl mx-auto">{quota.message}</p>

      {typeof quota.used === "number" && typeof quota.limit === "number" && (
        <div className="mt-6 max-w-md mx-auto">
          <div
            className="h-2 rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--c-surface-2)" }}
          >
            <div
              className="h-full bg-gradient-primary"
              style={{
                width: `${Math.min(100, (quota.used / quota.limit) * 100)}%`,
              }}
            />
          </div>
          <p className="mt-2 text-xs text-soft">
            {quota.used} / {quota.limit} fiches utilisées ce mois-ci
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          href="/tarifs"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-8 py-3 text-base font-semibold text-white shadow-lg hover:shadow-xl transition-all"
        >
          Passer au plan Étudiant — 4,99 €/mois
        </Link>
        <button
          onClick={onClose}
          className="inline-flex items-center justify-center gap-2 rounded-full border bg-surface px-6 py-3 text-sm font-medium text-app hover:bg-surface-2 transition-colors"
          style={{ borderColor: "var(--c-border-strong)" }}
        >
          Retour
        </button>
      </div>

      <p className="mt-6 text-xs text-soft">
        Le quota est remis à zéro le 1er de chaque mois.
      </p>
    </div>
  );
}

