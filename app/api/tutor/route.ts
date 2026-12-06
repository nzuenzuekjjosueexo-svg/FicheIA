import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { resolveSession } from "@/lib/fiche/auth-api";
import { buildTutorSystemPrompt } from "@/lib/fiche/prompts";
import { MODEL_BY_PLAN } from "@/lib/generate/shared";

export const runtime = "nodejs";
export const maxDuration = 45;

const TUTOR_DAILY_LIMIT = 30;

export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveSession(req);

    const body = (await req.json()) as {
      generation_id?: string;
      message?: string;
      title?: string;
      fiche?: string;
      summary?: string;
    };

    if (!body.message?.trim()) {
      return NextResponse.json({ error: "Message vide." }, { status: 400 });
    }

    const supabase = await createClient();
    if (ctx.userId) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("tutor_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.userId)
      .eq("role", "user")
      .gte("created_at", start.toISOString());

    if ((count ?? 0) >= TUTOR_DAILY_LIMIT) {
      return NextResponse.json(
        { error: `Limite de ${TUTOR_DAILY_LIMIT} messages tuteur / jour atteinte.` },
        { status: 429 }
      );
    }
    }

    let title = body.title || "";
    let fiche = body.fiche || "";
    let summary = body.summary || "";
    const genId = body.generation_id;

    if (genId && ctx.userId) {
      const { data: gen } = await supabase
        .from("generations")
        .select("title, content")
        .eq("id", genId)
        .eq("user_id", ctx.userId)
        .maybeSingle();
      if (gen) {
        title = gen.title as string;
        const c = gen.content as {
          fiche?: string;
          summary?: string;
        } | null;
        fiche = c?.fiche || fiche;
        summary = c?.summary || summary;
      }
    }

    if (!fiche.trim()) {
      return NextResponse.json({ error: "Contexte de cours manquant." }, { status: 400 });
    }

    const model =
      ctx.userPlan === "premium"
        ? ctx.model
        : MODEL_BY_PLAN.student;

    const history: { role: "user" | "assistant"; content: string }[] = [];
    if (genId && ctx.userId) {
      const { data: msgs } = await supabase
        .from("tutor_messages")
        .select("role, content")
        .eq("generation_id", genId)
        .eq("user_id", ctx.userId)
        .order("created_at", { ascending: true })
        .limit(12);
      for (const m of msgs || []) {
        if (m.role === "user" || m.role === "assistant") {
          history.push({
            role: m.role,
            content: m.content as string,
          });
        }
      }
    }

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });

    const msg = await anthropic.messages.create({
      model,
      max_tokens: 1024,
      system: buildTutorSystemPrompt(title, fiche, summary, ctx.filiere),
      messages: [
        ...history,
        { role: "user", content: body.message.trim() },
      ],
    });

    const text = msg.content.find((b) => b.type === "text");
    const reply =
      text && text.type === "text"
        ? text.text.trim()
        : "Je n'ai pas pu formuler de réponse.";

    if (genId && ctx.userId) {
      await supabase.from("tutor_messages").insert([
        {
          user_id: ctx.userId,
          generation_id: genId,
          role: "user",
          content: body.message.trim(),
        },
        {
          user_id: ctx.userId,
          generation_id: genId,
          role: "assistant",
          content: reply,
        },
      ]);
    }

    return NextResponse.json({ reply });
  } catch (e) {
    captureException(e, { route: "/api/tutor" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
