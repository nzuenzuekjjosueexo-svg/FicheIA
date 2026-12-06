/**
 * POST /api/manual-fiches/save
 * ------------------------------------------------------------------
 * Sauvegarde (insert ou update) une fiche manuelle pour l'utilisateur
 * connecté.
 *
 * Body JSON :
 *   {
 *     id?: string,            // null/absent = nouvelle fiche
 *     title: string,
 *     content_md: string,
 *     flashcards: { question: string, answer: string }[]
 *   }
 *
 * Réponse : { id: string }  (l'id de la fiche, utile pour la nouvelle)
 *
 * Sécurité : on utilise le client Supabase ssr (cookies), qui passe par
 * les RLS — un user ne peut donc que créer/modifier ses propres fiches.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type Body = {
  id?: string | null;
  title?: string;
  content_md?: string;
  flashcards?: { question: string; answer: string }[];
};

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connecte-toi pour sauvegarder." },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    const title = (body.title || "Sans titre").slice(0, 200);
    const content_md = body.content_md || "";
    const flashcards = Array.isArray(body.flashcards) ? body.flashcards : [];

    if (body.id) {
      // UPDATE
      const { error } = await supabase
        .from("manual_fiches")
        .update({ title, content_md, flashcards })
        .eq("id", body.id)
        .eq("user_id", user.id);
      if (error) throw error;
      return NextResponse.json({ id: body.id });
    }

    // INSERT
    const { data, error } = await supabase
      .from("manual_fiches")
      .insert({
        user_id: user.id,
        title,
        content_md,
        flashcards,
      })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({ id: data.id as string });
  } catch (e) {
    console.error("/api/manual-fiches/save error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur inconnue." },
      { status: 500 }
    );
  }
}
