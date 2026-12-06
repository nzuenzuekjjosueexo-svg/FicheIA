import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { requireUser, requirePremium } from "@/lib/fiche/auth-api";
import { stripJsonFence } from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const prem = requirePremium(auth.ctx);
    if (prem) return prem;

    const body = (await req.json()) as { folder_id?: string };
    if (!body.folder_id) {
      return NextResponse.json({ error: "folder_id requis." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: folder } = await supabase
      .from("study_folders")
      .select("id, name")
      .eq("id", body.folder_id)
      .eq("user_id", auth.ctx.userId)
      .maybeSingle();

    if (!folder) {
      return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });
    }

    const { data: links } = await supabase
      .from("folder_generations")
      .select("generation_id")
      .eq("folder_id", body.folder_id);

    const ids = (links || []).map((l) => l.generation_id as string);
    if (ids.length < 2) {
      return NextResponse.json(
        { error: "Ajoute au moins 2 fiches au dossier pour une synthèse UE." },
        { status: 400 }
      );
    }

    const { data: gens } = await supabase
      .from("generations")
      .select("title, content")
      .in("id", ids)
      .eq("user_id", auth.ctx.userId);

    const excerpts = (gens || [])
      .map((g, i) => {
        const c = g.content as { summary?: string; fiche?: string } | null;
        return `### Cours ${i + 1}: ${g.title}\n${c?.summary || ""}\n${(c?.fiche || "").slice(0, 2500)}`;
      })
      .join("\n\n");

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });

    const msg = await anthropic.messages.create({
      model: auth.ctx.model,
      max_tokens: 6000,
      system: `Tu synthétises plusieurs cours d'une même UE pour un étudiant français.
Réponds UNIQUEMENT en JSON :
{
  "title": "Synthèse UE — ...",
  "cross_links": ["Lien entre cours 1 et 2", "..."],
  "exam_focus": "Ce qui peut tomber ensemble au partiel (markdown)",
  "revision_plan": ["J-7 : ...", "J-3 : ...", "Veille : ..."]
}`,
      messages: [
        {
          role: "user",
          content: `Dossier : ${folder.name}\n\n${excerpts}`,
        },
      ],
    });

    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ error: "Réponse vide." }, { status: 502 });
    }

    const parsed = JSON.parse(stripJsonFence(text.text));
    return NextResponse.json(parsed);
  } catch (e) {
    captureException(e, { route: "/api/folders/synthesize" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
