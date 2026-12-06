import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { captureException } from "@/lib/sentry";
import { requireUser } from "@/lib/fiche/auth-api";
import { parseFiliere, parseSchoolLevel } from "@/lib/fiche/parse";
import type { StudyPrefs, Filiere, SchoolLevel } from "@/lib/fiche/types";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("filiere, study_prefs")
      .eq("id", auth.ctx.userId)
      .maybeSingle();

    const prefs = (data?.study_prefs || {}) as StudyPrefs;
    return NextResponse.json({
      filiere: parseFiliere(data?.filiere || prefs.filiere),
      school_level: parseSchoolLevel(prefs.school_level),
      exam_dates: prefs.exam_dates || [],
    });
  } catch (e) {
    captureException(e, { route: "/api/profile/study GET" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const body = (await req.json()) as {
      filiere?: Filiere;
      school_level?: SchoolLevel | "";
      exam_dates?: StudyPrefs["exam_dates"];
    };

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("profiles")
      .select("study_prefs, filiere")
      .eq("id", auth.ctx.userId)
      .maybeSingle();

    const prev = (existing?.study_prefs || {}) as StudyPrefs;
    const update: Record<string, unknown> = {};

    if (body.filiere) {
      update.filiere = parseFiliere(body.filiere);
    }

    const nextFiliere = body.filiere
      ? parseFiliere(body.filiere)
      : parseFiliere(existing?.filiere || prev.filiere);

    const schoolLevel =
      body.school_level === ""
        ? undefined
        : body.school_level !== undefined
          ? parseSchoolLevel(body.school_level)
          : prev.school_level;

    if (body.filiere || body.school_level !== undefined || body.exam_dates) {
      update.study_prefs = {
        filiere: nextFiliere,
        school_level: schoolLevel,
        exam_dates: (body.exam_dates ?? prev.exam_dates ?? []).slice(0, 12),
      };
    }

    const { error } = await supabase
      .from("profiles")
      .update(update)
      .eq("id", auth.ctx.userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    captureException(e, { route: "/api/profile/study PATCH" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
