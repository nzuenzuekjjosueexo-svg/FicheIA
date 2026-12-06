import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { requireUser } from "@/lib/fiche/auth-api";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const body = (await req.json()) as { generation_id?: string; days?: number };
    if (!body.generation_id) {
      return NextResponse.json({ error: "generation_id requis." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: gen } = await supabase
      .from("generations")
      .select("id")
      .eq("id", body.generation_id)
      .eq("user_id", auth.ctx.userId)
      .maybeSingle();

    if (!gen) {
      return NextResponse.json({ error: "Fiche introuvable." }, { status: 404 });
    }

    const days = Math.min(30, Math.max(1, body.days || 7));
    const token = randomBytes(16).toString("hex");
    const expires = new Date();
    expires.setDate(expires.getDate() + days);

    const { error } = await supabase.from("share_links").insert({
      token,
      user_id: auth.ctx.userId,
      generation_id: body.generation_id,
      expires_at: expires.toISOString(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";

    return NextResponse.json({
      token,
      url: `${origin}/partage/${token}`,
      expires_at: expires.toISOString(),
    });
  } catch (e) {
    captureException(e, { route: "/api/share" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
