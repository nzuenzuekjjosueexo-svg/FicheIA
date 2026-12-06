"use client";

import Link from "next/link";
import { CloudOff, LogIn } from "lucide-react";

type Props = {
  next?: string;
  compact?: boolean;
};

export default function GuestSaveBanner({ next = "/generate", compact }: Props) {
  if (compact) {
    return (
      <p
        className="text-xs rounded-lg border px-3 py-2 flex items-start gap-2"
        style={{
          borderColor: "var(--c-border)",
          backgroundColor: "var(--c-surface-2)",
          color: "var(--c-text-muted)",
        }}
      >
        <CloudOff className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>
          Essai sans compte · rien n&apos;est sauvegardé.{" "}
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="font-semibold underline"
            style={{ color: "var(--c-primary)" }}
          >
            Se connecter
          </Link>
        </span>
      </p>
    );
  }

  return (
    <div
      className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3"
      style={{
        backgroundColor: "var(--c-primary-soft)",
        borderColor: "var(--c-primary)",
      }}
    >
      <div className="flex gap-3 flex-1" style={{ color: "var(--c-primary)" }}>
        <CloudOff className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold">
            Essai sans compte · génération complète · rien n&apos;est sauvegardé
          </p>
          <p className="mt-1 opacity-90">
            Tu peux générer fiches, flashcards et quiz tout de suite. Sans
            connexion,{" "}
            <strong>rien n&apos;est enregistré sur nos serveurs</strong> : pas
            d&apos;historique, pas de partage, pas de reprise après fermeture
            de l&apos;onglet (brouillon local uniquement sur cette session).
          </p>
        </div>
      </div>
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all flex-shrink-0"
      >
        <LogIn className="w-4 h-4" />
        Compte gratuit
      </Link>
    </div>
  );
}
