import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { captureException } from "@/lib/sentry";
import { requireUser } from "@/lib/fiche/auth-api";
import { randomBytes } from "crypto";

function makeCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return auth.response;

    const supabase = await createClient();
    const { data: prof } = await supabase
      .from("profiles")
      .select("referral_code")
      .eq("id", auth.ctx.userId)
      .maybeSingle();

    let code = prof?.referral_code as string | undefined;
    if (!code) {
      code = makeCode();
      await supabase
        .from("profiles")
        .update({ referral_code: code })
        .eq("id", auth.ctx.userId);
    }

    const { count } = await supabase
      .from("referral_claims")
      .select("id", { count: "exact", head: true })
      .eq("referrer_id", auth.ctx.userId);

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";

    return NextResponse.json({
      code,
      link: `${origin}/login?ref=${code}`,
      referrals_count: count ?? 0,
    });
  } catch (e) {
    captureException(e, { route: "/api/referral GET" });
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

    const body = (await req.json()) as { code?: string };
    if (!body.code?.trim()) {
      return NextResponse.json({ error: "Code requis." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: self } = await supabase
      .from("profiles")
      .select("referred_by, referral_code")
      .eq("id", auth.ctx.userId)
      .maybeSingle();

    if (self?.referred_by) {
      return NextResponse.json({ error: "Parrainage déjà utilisé." }, { status: 400 });
    }

    if (self?.referral_code === body.code.trim().toUpperCase()) {
      return NextResponse.json({ error: "Tu ne peux pas utiliser ton propre code." }, { status: 400 });
    }

    const { data: referrer } = await supabase
      .from("profiles")
      .select("id")
      .eq("referral_code", body.code.trim().toUpperCase())
      .maybeSingle();

    if (!referrer) {
      return NextResponse.json({ error: "Code invalide." }, { status: 404 });
    }

    try {
      const admin = createAdminClient();
      await admin.from("referral_claims").insert({
        referrer_id: referrer.id,
        referred_id: auth.ctx.userId,
      });
      await admin
        .from("profiles")
        .update({ referred_by: referrer.id })
        .eq("id", auth.ctx.userId);
    } catch {
      await supabase.from("referral_claims").insert({
        referrer_id: referrer.id,
        referred_id: auth.ctx.userId,
      });
      await supabase
        .from("profiles")
        .update({ referred_by: referrer.id })
        .eq("id", auth.ctx.userId);
    }

    return NextResponse.json({
      ok: true,
      message: "Parrain enregistré ! Merci à ton ami.",
    });
  } catch (e) {
    captureException(e, { route: "/api/referral POST" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
