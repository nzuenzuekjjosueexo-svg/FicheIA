import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { captureException } from "@/lib/sentry";
import { resolveSession, requirePremium } from "@/lib/fiche/auth-api";
import { MODEL_BY_PLAN, MODEL_BY_PREFERENCE } from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Compare un extrait : Haiku vs Opus (Premium, 3×/mois côté client). */
export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveSession(req);

    const prem = requirePremium(ctx);
    if (prem) return prem;

    const body = (await req.json()) as { excerpt?: string; title?: string };
    if (!body.excerpt?.trim()) {
      return NextResponse.json({ error: "Extrait requis." }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API manquante." }, { status: 500 });
    }

    const prompt = `Améliore cet extrait de fiche "${body.title || "Cours"}" en 3-4 phrases clés (markdown court, français) :\n\n${body.excerpt.slice(0, 1500)}`;

    const anthropic = new Anthropic({ apiKey });
    const [haiku, opus] = await Promise.all([
      anthropic.messages.create({
        model: MODEL_BY_PLAN.free,
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      }),
      anthropic.messages.create({
        model: MODEL_BY_PREFERENCE.opus,
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      }),
    ]);

    const pick = (m: typeof haiku) => {
      const t = m.content.find((b) => b.type === "text");
      return t && t.type === "text" ? t.text.trim() : "";
    };

    return NextResponse.json({
      haiku: pick(haiku),
      opus: pick(opus),
    });
  } catch (e) {
    captureException(e, { route: "/api/compare-models" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
