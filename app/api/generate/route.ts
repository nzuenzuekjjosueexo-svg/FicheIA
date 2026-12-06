import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import type { PlanSection } from "@/lib/generate/types";
import {
  prettyModelLabel,
  resolveGenerateAuth,
  parseUploadedFile,
  buildDocumentBlock,
  stripJsonFence,
} from "@/lib/generate/shared";
import { buildEnrichedSystemPrompt } from "@/lib/fiche/prompts";
import {
  normalizeGeneratePayload,
  parseExamType,
  parseFiliere,
  toStoredContent,
} from "@/lib/fiche/parse";
import type { ExamType, Filiere } from "@/lib/fiche/types";

export const runtime = "nodejs";
export const maxDuration = 90;

function parsePlanJson(raw: string | null): PlanSection[] | undefined {
  if (!raw?.trim()) return undefined;
  try {
    const data = JSON.parse(raw) as {
      title?: string;
      sections?: PlanSection[];
    };
    const sections = (data.sections || [])
      .filter((s) => s.enabled !== false && s.heading?.trim())
      .map((s) => ({
        id: s.id,
        heading: s.heading.trim(),
        summary: s.summary,
        enabled: true,
      }));
    return sections.length > 0 ? sections : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveGenerateAuth(req);
    if (!auth.ok) return auth.response;

    const { ctx } = auth;
    const { userId, model, supabaseConfigured } = ctx;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Clé API Anthropic manquante. Ajoute ANTHROPIC_API_KEY dans le fichier .env.local et relance le serveur.",
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const parsedFile = await parseUploadedFile(formData.get("file"));
    if (!parsedFile.ok) return parsedFile.response;

    const planTitle = formData.get("planTitle");
    const approvedSections = parsePlanJson(
      typeof formData.get("plan") === "string"
        ? (formData.get("plan") as string)
        : null
    );

    const examType = parseExamType(formData.get("examType"));
    let filiere: Filiere = parseFiliere(formData.get("filiere"));
    const folderId =
      typeof formData.get("folderId") === "string"
        ? formData.get("folderId")
        : null;

    if (supabaseConfigured && userId) {
      const supabase = await createClient();
      const { data: prof } = await supabase
        .from("profiles")
        .select("filiere")
        .eq("id", userId)
        .maybeSingle();
      if (prof?.filiere && filiere === "general") {
        filiere = parseFiliere(prof.filiere);
      }
    }

    const anthropic = new Anthropic({ apiKey });
    const documentBlock = buildDocumentBlock(parsedFile.file);

    const userText = approvedSections?.length
      ? `Voici mon cours. Génère le matériel de révision (type d'épreuve : ${examType}) en suivant STRICTEMENT le plan approuvé (${
          approvedSections.length
        } sections). Titre suggéré : ${typeof planTitle === "string" ? planTitle : "selon le document"}.`
      : `Voici mon cours. Génère le matériel de révision complet pour une épreuve de type : ${examType}.`;

    const message = await anthropic.messages.create({
      model,
      max_tokens: 12000,
      system: buildEnrichedSystemPrompt(
        approvedSections,
        examType as ExamType,
        filiere
      ),
      messages: [
        {
          role: "user",
          content: [
            documentBlock,
            { type: "text", text: userText },
          ],
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "Réponse vide de l'IA. Réessaye." },
        { status: 502 }
      );
    }

    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(stripJsonFence(textBlock.text)) as Record<string, unknown>;
    } catch {
      console.error("JSON parse failed. Raw:", textBlock.text.slice(0, 500));
      return NextResponse.json(
        {
          error:
            "L'IA a renvoyé un format invalide. Réessaye, ou tente un autre fichier.",
        },
        { status: 502 }
      );
    }

    const parsed = normalizeGeneratePayload(raw, examType, filiere);

    if (!parsed.title || !parsed.fiche || !parsed.flashcards.length) {
      return NextResponse.json(
        { error: "Réponse incomplète de l'IA. Réessaye." },
        { status: 502 }
      );
    }

    let generationId: string | undefined;

    if (supabaseConfigured && userId) {
      try {
        const supabase = await createClient();
        const row: Record<string, unknown> = {
          user_id: userId,
          title: parsed.title.slice(0, 200),
          content: toStoredContent(parsed),
          model_used: model,
          exam_type: examType,
        };
        if (folderId) row.folder_id = folderId;

        const { data: inserted, error: insertError } = await supabase
          .from("generations")
          .insert(row)
          .select("id")
          .single();

        if (insertError && /content|model_used|exam_type|folder_id/i.test(insertError.message)) {
          const { data: fb } = await supabase
            .from("generations")
            .insert({
              user_id: userId,
              title: parsed.title.slice(0, 200),
              content: toStoredContent(parsed),
            })
            .select("id")
            .single();
          generationId = fb?.id;
        } else if (!insertError && inserted) {
          generationId = inserted.id as string;
          if (folderId && generationId) {
            await supabase.from("folder_generations").insert({
              folder_id: folderId,
              generation_id: generationId,
            });
          }
        }
      } catch (e) {
        console.error("Insert generations crash:", e);
      }
    }

    const isOpus = model.includes("opus");

    return NextResponse.json({
      ...parsed,
      model_used: model,
      model_label: prettyModelLabel(model),
      generation_id: generationId,
      deep_analysis: isOpus,
    });
  } catch (e: unknown) {
    console.error("Generate API error:", e);
    captureException(e, { route: "/api/generate" });
    const message =
      e instanceof Error ? e.message : "Erreur inconnue côté serveur.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
