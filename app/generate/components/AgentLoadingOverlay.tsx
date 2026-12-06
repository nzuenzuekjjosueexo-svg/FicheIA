"use client";

import { useEffect, useState } from "react";
import "./agent-loading.css";

export type AgentPhase =
  | "extract"
  | "concepteur"
  | "designer"
  | "celebration"
  | null;

export type FileKind = "pdf" | "image" | null;

type Props = {
  visible: boolean;
  phase: AgentPhase;
  fileKind: FileKind;
  stepLabel?: string;
  modelLabel?: string;
  onCelebrationDone?: () => void;
};

const STEP_META: Record<
  Exclude<AgentPhase, null>,
  { step: string; title: string; sub: string }
> = {
  extract: {
    step: "Étape 1 · Extracteur",
    title: "Lecture du document",
    sub: "Analyse du fichier en cours…",
  },
  concepteur: {
    step: "Étape 2 · Concepteur",
    title: "Construction du plan",
    sub: "Structuration des sections clés…",
  },
  designer: {
    step: "Étape 3 · Designer",
    title: "Génération de la fiche",
    sub: "Rédaction, flashcards et quiz…",
  },
  celebration: {
    step: "Terminé",
    title: "Fiche prête !",
    sub: "Bravo, tu peux réviser.",
  },
};

function ConfettiBits() {
  return (
    <div className="agent-confetti" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

function RobotExtract({ fileKind }: { fileKind: FileKind }) {
  const isPdf = fileKind === "pdf";
  return (
    <svg
      viewBox="0 0 120 120"
      className="agent-extract w-full h-full"
      aria-hidden
    >
      <g className="agent-robot-body">
        <rect
          x="30"
          y="28"
          width="60"
          height="52"
          rx="10"
          fill="var(--c-primary-soft)"
          stroke="var(--c-primary)"
          strokeWidth="2"
        />
        <g className="agent-eye-group">
          <circle cx="48" cy="48" r="6" fill="var(--c-primary)" />
          <circle cx="72" cy="48" r="6" fill="var(--c-primary)" />
          <circle cx="50" cy="47" r="2" fill="white" />
          <circle cx="74" cy="47" r="2" fill="white" />
        </g>
        <rect
          x="42"
          y="62"
          width="36"
          height="4"
          rx="2"
          fill="var(--c-primary)"
          opacity="0.5"
        />
      </g>
      <g className="agent-doc-icon" transform="translate(78, 68)">
        {isPdf ? (
          <>
            <rect
              x="0"
              y="0"
              width="28"
              height="34"
              rx="3"
              fill="var(--c-surface)"
              stroke="var(--c-accent)"
              strokeWidth="2"
            />
            <text
              x="14"
              y="22"
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill="var(--c-accent)"
            >
              PDF
            </text>
          </>
        ) : (
          <>
            <rect
              x="0"
              y="0"
              width="28"
              height="34"
              rx="3"
              fill="var(--c-surface)"
              stroke="var(--c-primary)"
              strokeWidth="2"
            />
            <circle
              cx="14"
              cy="14"
              r="5"
              fill="var(--c-primary-soft)"
              stroke="var(--c-primary)"
              strokeWidth="1.5"
            />
            <path
              d="M4 28 L10 20 L16 24 L22 16 L26 28 Z"
              fill="var(--c-primary)"
              opacity="0.6"
            />
          </>
        )}
      </g>
    </svg>
  );
}

function RobotConcepteur() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="agent-concepteur w-full h-full"
      aria-hidden
    >
      <g className="agent-robot-body">
        <rect
          x="28"
          y="32"
          width="64"
          height="50"
          rx="10"
          fill="var(--c-primary-soft)"
          stroke="var(--c-primary)"
          strokeWidth="2"
        />
        <circle cx="48" cy="52" r="5" fill="var(--c-primary)" />
        <circle cx="72" cy="52" r="5" fill="var(--c-primary)" />
        <path
          d="M44 68 Q60 76 76 68"
          stroke="var(--c-primary)"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g className="agent-bulb">
        <ellipse
          cx="60"
          cy="18"
          rx="14"
          ry="12"
          fill="#fef08a"
          stroke="#eab308"
          strokeWidth="2"
        />
        <rect x="54" y="28" width="12" height="6" rx="2" fill="#94a3b8" />
        <line
          x1="60"
          y1="6"
          x2="60"
          y2="2"
          stroke="#eab308"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="72"
          y1="12"
          x2="76"
          y2="8"
          stroke="#eab308"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="48"
          y1="12"
          x2="44"
          y2="8"
          stroke="#eab308"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function RobotDesigner() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="agent-designer w-full h-full"
      aria-hidden
    >
      <g className="agent-robot-body">
        <rect
          x="30"
          y="30"
          width="60"
          height="52"
          rx="10"
          fill="var(--c-primary-soft)"
          stroke="var(--c-primary)"
          strokeWidth="2"
        />
        <circle cx="50" cy="50" r="5" fill="var(--c-primary)" />
        <circle cx="70" cy="50" r="5" fill="var(--c-primary)" />
        <rect
          x="38"
          y="64"
          width="44"
          height="3"
          rx="1.5"
          fill="var(--c-border-strong)"
        />
        <rect
          x="38"
          y="70"
          width="32"
          height="3"
          rx="1.5"
          fill="var(--c-border)"
        />
      </g>
      <g className="agent-pencil">
        <polygon points="78,78 95,62 100,67 83,83" fill="#f59e0b" />
        <rect
          x="93"
          y="58"
          width="8"
          height="6"
          transform="rotate(-45 97 61)"
          fill="#64748b"
        />
      </g>
    </svg>
  );
}

function RobotCelebration() {
  return (
    <div className="agent-celebration w-full h-full relative">
      <ConfettiBits />
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden>
        <g className="agent-robot-body">
          <rect
            x="28"
            y="34"
            width="64"
            height="48"
            rx="10"
            fill="var(--c-primary-soft)"
            stroke="var(--c-primary)"
            strokeWidth="2"
          />
          <path
            d="M42 50 Q48 42 54 50"
            stroke="var(--c-primary)"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M66 50 Q72 42 78 50"
            stroke="var(--c-primary)"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M44 66 Q60 78 76 66"
            stroke="var(--c-primary)"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          <line
            x1="22"
            y1="50"
            x2="10"
            y2="38"
            stroke="var(--c-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="98"
            y1="50"
            x2="110"
            y2="38"
            stroke="var(--c-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

function stepClass(active: boolean, phase: AgentPhase, current: AgentPhase) {
  if (!phase || phase !== current) return "agent-step hidden";
  return active ? "agent-step active" : "agent-step hidden";
}

export default function AgentLoadingOverlay({
  visible,
  phase,
  fileKind,
  stepLabel,
  modelLabel,
  onCelebrationDone,
}: Props) {
  const [fadeOut, setFadeOut] = useState(false);
  const [hidden, setHidden] = useState(!visible);

  useEffect(() => {
    if (!visible) {
      setFadeOut(false);
      setHidden(true);
      return;
    }
    setHidden(false);
    setFadeOut(false);
  }, [visible]);

  useEffect(() => {
    if (phase !== "celebration" || !visible) return;

    const danceTimer = setTimeout(() => setFadeOut(true), 1800);
    const hideTimer = setTimeout(() => {
      setHidden(true);
      onCelebrationDone?.();
    }, 2300);

    return () => {
      clearTimeout(danceTimer);
      clearTimeout(hideTimer);
    };
  }, [phase, visible, onCelebrationDone]);

  if (hidden && !visible) return null;

  const meta = phase ? STEP_META[phase] : null;
  const overlayClass = [
    "agent-overlay",
    !visible || hidden ? "hidden" : "",
    fadeOut ? "fade-out" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={overlayClass}
      role="status"
      aria-live="polite"
      aria-busy={phase !== "celebration"}
    >
      <div className="agent-panel">
        {meta && (
          <>
            <p className="agent-step-label">{stepLabel || meta.step}</p>
            <p className="agent-title">{meta.title}</p>
            <p className="agent-sub">{meta.sub}</p>
          </>
        )}

        <div className="agent-robot-wrap">
          <div
            className={stepClass(phase === "extract", phase, "extract")}
          >
            <RobotExtract fileKind={fileKind} />
          </div>
          <div
            className={stepClass(phase === "concepteur", phase, "concepteur")}
          >
            <RobotConcepteur />
          </div>
          <div
            className={stepClass(phase === "designer", phase, "designer")}
          >
            <RobotDesigner />
          </div>
          <div
            className={`${stepClass(phase === "celebration", phase, "celebration")} agent-celebration`}
          >
            <RobotCelebration />
          </div>
        </div>

        {modelLabel && phase !== "celebration" && (
          <p className="agent-model">Modèle : {modelLabel}</p>
        )}
      </div>
    </div>
  );
}
