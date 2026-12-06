"use client";

import { useState } from "react";
import Link from "next/link";
import { FolderOpen, Loader2, Plus, Sparkles, Upload } from "lucide-react";
import { usePlan } from "@/lib/usePlan";
import MarkdownLite from "@/app/components/MarkdownLite";

type Folder = {
  id: string;
  name: string;
  description: string | null;
  exam_date: string | null;
  created_at: string;
};

export default function DossiersClient({
  initialFolders,
}: {
  initialFolders: Folder[];
}) {
  const [folders, setFolders] = useState(initialFolders);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [synth, setSynth] = useState<Record<string, string>>({});
  const [synthLoading, setSynthLoading] = useState<string | null>(null);
  const { isPremium } = usePlan();

  const createFolder = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = (await res.json()) as { folder?: Folder; error?: string };
      if (!res.ok) throw new Error(data.error);
      if (data.folder) {
        setFolders((f) => [data.folder!, ...f]);
        setName("");
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  const runSynthesize = async (folderId: string) => {
    if (!isPremium) {
      alert("Synthèse UE réservée au plan Premium.");
      return;
    }
    setSynthLoading(folderId);
    try {
      const res = await fetch("/api/folders/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_id: folderId }),
      });
      const data = (await res.json()) as {
        exam_focus?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error);
      setSynth((s) => ({
        ...s,
        [folderId]: data.exam_focus || JSON.stringify(data, null, 2),
      }));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSynthLoading(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold text-app flex items-center gap-2">
        <FolderOpen className="w-8 h-8" style={{ color: "var(--c-primary)" }} />
        Mes dossiers UE
      </h1>
      <p className="text-muted mt-2">
        Regroupe plusieurs cours, puis génère des fiches liées au dossier via{" "}
        <code className="text-xs bg-surface-2 px-1 rounded">?folder=id</code> sur
        la page Génération.
      </p>

      <div className="mt-8 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. L2 Droit — Droit civil"
          className="flex-1 rounded-xl border px-4 py-2 text-sm bg-surface"
          style={{ borderColor: "var(--c-border)" }}
        />
        <button
          type="button"
          onClick={createFolder}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2 text-sm font-semibold text-white"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Créer
        </button>
      </div>

      <ul className="mt-10 space-y-4">
        {folders.length === 0 && (
          <p className="text-muted text-center py-12">
            Aucun dossier. Crée-en un pour organiser ton semestre.
          </p>
        )}
        {folders.map((f) => (
          <li
            key={f.id}
            className="rounded-2xl border bg-surface p-6"
            style={{ borderColor: "var(--c-border)" }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-app">{f.name}</h2>
                {f.exam_date && (
                  <p className="text-xs text-muted mt-1">
                    Examen : {new Date(f.exam_date).toLocaleDateString("fr-FR")}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/generate?folder=${f.id}`}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
                  style={{ borderColor: "var(--c-border-strong)" }}
                >
                  <Upload className="w-3.5 h-3.5" /> Ajouter une fiche
                </Link>
                {isPremium && (
                  <button
                    type="button"
                    onClick={() => runSynthesize(f.id)}
                    disabled={synthLoading === f.id}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      borderColor: "var(--c-primary)",
                      color: "var(--c-primary)",
                    }}
                  >
                    {synthLoading === f.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Synthèse UE
                  </button>
                )}
              </div>
            </div>
            {synth[f.id] && (
              <div className="mt-4 pt-4 border-t text-sm" style={{ borderColor: "var(--c-border)" }}>
                <MarkdownLite source={synth[f.id]} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
