import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { captureException } from "@/lib/sentry";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json({ error: "Token manquant." }, { status: 400 });
    }

    let admin;
    try {
      admin = createAdminClient();
    } catch {
      return NextResponse.json(
        { error: "Partage non configuré (service role)." },
        { status: 503 }
      );
    }

    const { data: link } = await admin
      .from("share_links")
      .select("generation_id, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (!link || new Date(link.expires_at as string) < new Date()) {
      return NextResponse.json({ error: "Lien expiré ou invalide." }, { status: 404 });
    }

    const { data: gen } = await admin
      .from("generations")
      .select("title, content, model_used, created_at")
      .eq("id", link.generation_id)
      .maybeSingle();

    if (!gen) {
      return NextResponse.json({ error: "Fiche introuvable." }, { status: 404 });
    }

    return NextResponse.json({
      title: gen.title,
      content: gen.content,
      model_used: gen.model_used,
      created_at: gen.created_at,
      expires_at: link.expires_at,
    });
  } catch (e) {
    captureException(e, { route: "/api/share/[token]" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
