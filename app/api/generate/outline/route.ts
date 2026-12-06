import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { captureException } from "@/lib/sentry";
import type { OutlineResponse } from "@/lib/generate/types";
import {
  prettyModelLabel,
  resolveGenerateAuth,
  resolveOutlineModel,
  parseUploadedFile,
  buildDocumentBlock,
  stripJsonFence,
} from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 45;

const OUTLINE_SYSTEM_PROMPT = `Tu es un assistant pédagogique expert qui analyse des cours pour en extraire un plan de révision.
À partir du document fourni, tu proposes une structure narrative claire en français.

Tu DOIS répondre UNIQUEMENT avec un objet JSON valide, sans texte avant ou après :

{
  "title": "Titre court du cours (max 80 caractères)",
  "sections": [
    { "id": "s1", "heading": "Titre de section", "summary": "Une ligne résumant le contenu" }
  ]
}

Règles strictes :
- Entre 4 et 8 sections, chacune avec un id unique (s1, s2, s3…).
- Quand le contenu s'y prête, structure narrative : Problème / Contexte → Concepts clés → Solution ou méthode → Preuves, chiffres ou exemples → Conclusion ou applications.
- Adapte les intitulés au domaine du cours (sciences, histoire, droit, etc.) — ne force pas des libellés génériques si le document ne s'y prête pas.
- Les summaries font une seule phrase chacune.
- Reste fidèle au document ; n'invente pas de sections absentes du cours.
- Tout en français, même si le document est dans une autre langue.`;

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveGenerateAuth(req, {
      checkMonthlyQuota: true,
      rateLimitKeyPrefix: "generate-outline",
      ipLimit: 10,
    });
    if (!auth.ok) return auth.response;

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

    const model = resolveOutlineModel();

    const anthropic = new Anthropic({ apiKey });
    const documentBlock = buildDocumentBlock(parsedFile.file);

    const message = await anthropic.messages.create({
      model,
      max_tokens: 1200,
      system: OUTLINE_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            documentBlock,
            {
              type: "text",
              text: "Analyse ce cours et renvoie le plan JSON demandé (4 à 8 sections).",
            },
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

    let parsed: OutlineResponse;
    try {
      parsed = JSON.parse(stripJsonFence(textBlock.text)) as OutlineResponse;
    } catch {
      return NextResponse.json(
        {
          error:
            "L'IA a renvoyé un format invalide pour le plan. Réessaye ou change de fichier.",
        },
        { status: 502 }
      );
    }

    if (
      !parsed.title ||
      !Array.isArray(parsed.sections) ||
      parsed.sections.length < 2
    ) {
      return NextResponse.json(
        { error: "Plan incomplet de l'IA. Réessaye." },
        { status: 502 }
      );
    }

    const sections = parsed.sections
      .slice(0, 8)
      .map((s, i) => ({
        id: s.id || `s${i + 1}`,
        heading: String(s.heading || `Section ${i + 1}`).slice(0, 120),
        summary: String(s.summary || "").slice(0, 200),
      }))
      .filter((s) => s.heading.trim());

    if (sections.length < 2) {
      return NextResponse.json(
        { error: "Plan trop court. Réessaye." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      title: parsed.title.slice(0, 80),
      sections,
      model_used: model,
      model_label: prettyModelLabel(model),
    });
  } catch (e: unknown) {
    console.error("Outline API error:", e);
    captureException(e, { route: "/api/generate/outline" });
    const message =
      e instanceof Error ? e.message : "Erreur inconnue côté serveur.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
