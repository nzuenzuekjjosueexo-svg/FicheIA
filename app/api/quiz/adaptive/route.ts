import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { captureException } from "@/lib/sentry";
import { resolveSession } from "@/lib/fiche/auth-api";
import { stripJsonFence } from "@/lib/generate/shared";
import type { QuizQuestion } from "@/lib/fiche/types";
import { MODEL_BY_PLAN } from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveSession(req);

    const body = (await req.json()) as {
      fiche?: string;
      weak_topics?: string[];
      count?: number;
    };

    const topics = body.weak_topics?.filter(Boolean) || [];
    if (!body.fiche?.trim() || topics.length === 0) {
      return NextResponse.json(
        { error: "Fiche et notions faibles requises." },
        { status: 400 }
      );
    }

    const model =
      ctx.userPlan === "free"
        ? MODEL_BY_PLAN.free
        : ctx.userPlan === "student"
          ? MODEL_BY_PLAN.student
          : ctx.model;

    const count = Math.min(5, Math.max(1, body.count || 3));

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });

    const msg = await anthropic.messages.create({
      model,
      max_tokens: 3000,
      system: `Tu génères des QCM de révision en français. Réponds UNIQUEMENT en JSON :
{ "quiz": [{ "question": "...", "options": ["A","B","C","D"], "correctIndex": 0, "explanation": "...", "topic": "..." }] }
Exactement ${count} questions, ciblant les notions faibles fournies.`,
      messages: [
        {
          role: "user",
          content: `Notions faibles : ${topics.join(", ")}\n\nFiche :\n${body.fiche.slice(0, 8000)}`,
        },
      ],
    });

    const text = msg.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json({ error: "Réponse vide." }, { status: 502 });
    }

    const parsed = JSON.parse(stripJsonFence(text.text)) as {
      quiz?: QuizQuestion[];
    };

    return NextResponse.json({
      quiz: Array.isArray(parsed.quiz) ? parsed.quiz : [],
    });
  } catch (e) {
    captureException(e, { route: "/api/quiz/adaptive" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
