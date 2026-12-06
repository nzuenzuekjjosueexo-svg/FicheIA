import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  resolveGenerationModel,
  isOpusUnlockedForTesting,
} from "@/lib/generate/shared";
import { parseFiliere } from "./parse";
import type { Filiere } from "./types";

export type SessionCtx = {
  userId: string | null;
  isGuest: boolean;
  userPlan: "free" | "student" | "premium";
  model: string;
  filiere: Filiere;
};

/** @deprecated Utiliser SessionCtx */
export type ApiUserCtx = SessionCtx & { userId: string };

type ProfileRow = {
  plan?: "free" | "student" | "premium" | null;
  preferred_model?: "haiku" | "sonnet" | "opus" | null;
  filiere?: string | null;
};

export async function resolveSession(_req?: NextRequest): Promise<SessionCtx> {
  const guest: SessionCtx = {
    userId: null,
    isGuest: true,
    userPlan: "free",
    model: resolveGenerationModel("free", null),
    filiere: "general",
  };

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return guest;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return guest;

  let profile: ProfileRow | null = null;
  const full = await supabase
    .from("profiles")
    .select("plan, preferred_model, filiere")
    .eq("id", user.id)
    .maybeSingle();

  if (full.error && /preferred_model|filiere/i.test(full.error.message)) {
    const fb = await supabase
      .from("profiles")
      .select("plan, preferred_model")
      .eq("id", user.id)
      .maybeSingle();
    profile = (fb.data as ProfileRow | null) ?? null;
  } else {
    profile = (full.data as ProfileRow | null) ?? null;
  }

  const userPlan = (profile?.plan as SessionCtx["userPlan"]) || "free";
  const canPref = userPlan === "premium" || isOpusUnlockedForTesting();
  const preferred = canPref ? profile?.preferred_model ?? null : null;

  return {
    userId: user.id,
    isGuest: false,
    userPlan,
    model: resolveGenerationModel(userPlan, preferred),
    filiere: parseFiliere(profile?.filiere),
  };
}

export async function requireUser(
  req: NextRequest
): Promise<
  | { ok: true; ctx: SessionCtx & { userId: string } }
  | { ok: false; response: NextResponse }
> {
  const ctx = await resolveSession(req);
  if (ctx.isGuest || !ctx.userId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Connecte-toi pour cette fonctionnalité.", requiresLogin: true },
        { status: 401 }
      ),
    };
  }
  return { ok: true, ctx: ctx as SessionCtx & { userId: string } };
}

export function requirePremium(ctx: SessionCtx): NextResponse | null {
  if (ctx.userPlan !== "premium" && !isOpusUnlockedForTesting()) {
    return NextResponse.json(
      {
        error: "Fonctionnalité réservée au plan Premium.",
        code: "premium_required",
      },
      { status: 403 }
    );
  }
  return null;
}
