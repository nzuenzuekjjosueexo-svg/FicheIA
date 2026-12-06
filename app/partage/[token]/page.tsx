"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, FileText } from "lucide-react";
import MarkdownLite from "@/app/components/MarkdownLite";
import type { GenerationContent } from "@/lib/fiche/types";

export default function PartagePage() {
  const params = useParams();
  const token = params.token as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState<GenerationContent | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/share/${token}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          title?: string;
          content?: GenerationContent;
          error?: string;
          expires_at?: string;
        };
        if (!res.ok) throw new Error(data.error);
        setTitle(data.title || "");
        setContent(data.content || null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Erreur"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-muted" />
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center">
        <p className="text-red-600">{error || "Fiche introuvable."}</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <p className="text-xs text-muted mb-2">Fiche partagée via FicheIA · lecture seule</p>
      <h1 className="text-2xl font-bold text-app flex items-center gap-2">
        <FileText className="w-6 h-6" /> {title}
      </h1>
      <p className="text-muted mt-2">{content.summary}</p>
      <div className="mt-8 rounded-2xl border bg-surface p-8" style={{ borderColor: "var(--c-border)" }}>
        <MarkdownLite source={content.fiche} />
      </div>
    </div>
  );
}
