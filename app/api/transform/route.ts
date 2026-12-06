import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { captureException } from "@/lib/sentry";
import { resolveSession } from "@/lib/fiche/auth-api";
import { TRANSFORM_PROMPTS } from "@/lib/fiche/prompts";
import type { PedagogyMode } from "@/lib/fiche/types";
import { MODEL_BY_PLAN } from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 45;

const VALID: PedagogyMode[] = [
  "storytelling",
  "feynman",
  "counterexamples",
  "mindmap",
  "bilingual",
  "eveille",
];

export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveSession(req);

    const body = (await req.json()) as {
      mode?: PedagogyMode;
      fiche?: string;
      title?: string;
    };

    const mode = body.mode;
    if (!mode || !VALID.includes(mode)) {
      return NextResponse.json({ error: "Mode invalide." }, { status: 400 });
    }
    if (!body.fiche?.trim()) {
      return NextResponse.json({ error: "Fiche manquante." }, { status: 400 });
    }

    const premiumModes: PedagogyMode[] = [
      "storytelling",
      "feynman",
      "counterexamples",
      "mindmap",
      "bilingual",
    ];
    if (
      premiumModes.includes(mode) &&
      ctx.userPlan === "free"
    ) {
      return NextResponse.json(
        { error: "Modes avancés réservés aux abonnés Étudiant ou Premium.", code: "paid_required" },
        { status: 403 }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API Anthropic manquante." }, { status: 500 });
    }

    const model =
      ctx.userPlan === "premium"
        ? ctx.model
        : MODEL_BY_PLAN.student;

    const promptFn = TRANSFORM_PROMPTS[mode];
    const anthropic = new Anthropic({ apiKey });
    const msg = await anthropic.messages.create({
      model,
      max_tokens: 6000,
      messages: [
        {
          role: "user",
          content: promptFn(body.fiche, body.title || "Cours"),
        },
      ],
    });

    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ error: "Réponse vide." }, { status: 502 });
    }

    return NextResponse.json({ fiche: text.text.trim(), mode });
  } catch (e) {
    captureException(e, { route: "/api/transform" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
