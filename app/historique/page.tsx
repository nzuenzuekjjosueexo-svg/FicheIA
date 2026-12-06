import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HistoryClient from "./HistoryClient";
import GuestHistorique from "./GuestHistorique";

export const dynamic = "force-dynamic";

/**
 * /historique — liste de toutes les fiches générées par l'utilisateur.
 *
 * Côté serveur : on vérifie l'auth et on charge les générations. Si la
 * migration 003 n'est pas passée, la colonne `content` n'existe pas mais
 * on s'en fout : la page tournera avec les titres seuls et un message
 * explicatif.
 */
export default async function HistoriquePage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-app">Historique</h1>
        <p className="mt-4 text-muted">
          Cette page nécessite Supabase. Configure tes clés dans
          <code className="mx-1 px-1 py-0.5 rounded bg-surface-2 text-sm">
            .env.local
          </code>
          puis relance le serveur.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return <GuestHistorique />;
  }

  // On tente la lecture complète (avec content + model_used).
  // Si la migration 003 n'est pas passée, on retombe sur title + created_at.
  let rows: HistoryRow[] = [];
  let contentAvailable = true;
  try {
    const { data, error } = await supabase
      .from("generations")
      .select("id, title, created_at, content, model_used")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      contentAvailable = false;
      const fallback = await supabase
        .from("generations")
        .select("id, title, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      rows = (fallback.data || []).map((r) => ({
        id: r.id as string,
        title: r.title as string,
        created_at: r.created_at as string,
        content: null,
        model_used: null,
      }));
    } else {
      rows = (data || []) as HistoryRow[];
    }
  } catch {
    contentAvailable = false;
  }

  return <HistoryClient rows={rows} contentAvailable={contentAvailable} />;
}

export type HistoryRow = {
  id: string;
  title: string;
  created_at: string;
  content: {
    summary?: string;
    fiche?: string;
    flashcards?: { question: string; answer: string }[];
    quiz?: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  } | null;
  model_used: string | null;
};
