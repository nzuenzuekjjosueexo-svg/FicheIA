import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { requireUser } from "@/lib/fiche/auth-api";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("study_folders")
      .select("id, name, description, exam_date, created_at")
      .eq("user_id", auth.ctx.userId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ folders: data || [] });
  } catch (e) {
    captureException(e, { route: "/api/folders GET" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const body = (await req.json()) as {
      name?: string;
      description?: string;
      exam_date?: string;
    };

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Nom requis." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("study_folders")
      .insert({
        user_id: auth.ctx.userId,
        name: body.name.trim().slice(0, 120),
        description: body.description?.trim() || null,
        exam_date: body.exam_date || null,
      })
      .select("id, name, description, exam_date, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ folder: data });
  } catch (e) {
    captureException(e, { route: "/api/folders POST" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
