import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { resolveSession } from "@/lib/fiche/auth-api";

export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveSession(req);

    const body = (await req.json()) as {
      generation_id?: string;
      score?: number;
      total?: number;
      weak_topics?: string[];
    };

    if (
      !body.generation_id ||
      typeof body.score !== "number" ||
      typeof body.total !== "number"
    ) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }

    if (ctx.userId && body.generation_id) {
      const supabase = await createClient();
      const weak = body.weak_topics || [];

      const { error } = await supabase.from("quiz_attempts").insert({
        user_id: ctx.userId,
        generation_id: body.generation_id,
        score: body.score,
        total: body.total,
        weak_topics: weak,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (weak.length > 0) {
        const { data: gen } = await supabase
          .from("generations")
          .select("content")
          .eq("id", body.generation_id)
          .eq("user_id", ctx.userId)
          .maybeSingle();

        if (gen?.content) {
          const content = gen.content as Record<string, unknown>;
          const prev = (content.weak_topics || {}) as Record<string, number>;
          for (const t of weak) {
            prev[t] = (prev[t] || 0) + 1;
          }
          await supabase
            .from("generations")
            .update({ content: { ...content, weak_topics: prev } })
            .eq("id", body.generation_id);
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    captureException(e, { route: "/api/quiz/attempt" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
