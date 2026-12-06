import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const FREE_MONTHLY_QUOTA = 3;

export const MODEL_BY_PLAN = {
  free: "claude-haiku-4-5-20251001",
  student: "claude-sonnet-4-5-20250929",
  premium: "claude-opus-4-1-20250805",
} as const;

export const MODEL_BY_PREFERENCE: Record<"haiku" | "sonnet" | "opus", string> =
  {
    haiku: "claude-haiku-4-5-20251001",
    sonnet: "claude-sonnet-4-5-20250929",
    opus: "claude-opus-4-1-20250805",
  };

/** Modèle léger pour la phase plan (outline) — économise les crédits. */
export const OUTLINE_MODEL = "claude-haiku-4-5-20251001";

/**
 * Déverrouillage temporaire d'Opus pour les tests (plans free / student).
 *
 * Activer : `UNLOCK_OPUS_FOR_TESTING=true` dans `.env.local`, puis redémarrer `npm run dev`.
 * Re-verrouiller avant prod :
 *   1. Mettre `UNLOCK_OPUS_FOR_TESTING=false` ou supprimer la ligne
 *   2. Redémarrer le serveur
 *   3. Vérifier qu'un compte gratuit reçoit Haiku et qu'un Étudiant reçoit Sonnet
 *
 * Note : `ANTHROPIC_MODEL` (si défini) reste prioritaire sur tout le reste.
 */
export function isOpusUnlockedForTesting(): boolean {
  return process.env.UNLOCK_OPUS_FOR_TESTING === "true";
}

export function resolveGenerationModel(
  userPlan: "free" | "student" | "premium",
  preferredModel: "haiku" | "sonnet" | "opus" | null
): string {
  const envOverride = process.env.ANTHROPIC_MODEL?.trim();
  if (envOverride) return envOverride;
  if (preferredModel) return MODEL_BY_PREFERENCE[preferredModel];
  if (isOpusUnlockedForTesting()) return MODEL_BY_PREFERENCE.opus;
  return MODEL_BY_PLAN[userPlan];
}

export function resolveOutlineModel(): string {
  const envOverride = process.env.ANTHROPIC_MODEL?.trim();
  if (envOverride) return envOverride;
  if (isOpusUnlockedForTesting()) return MODEL_BY_PREFERENCE.opus;
  return OUTLINE_MODEL;
}

export function prettyModelLabel(model: string): string {
  if (model.includes("opus")) return "Claude Opus";
  if (model.includes("sonnet")) return "Claude Sonnet";
  if (model.includes("haiku")) return "Claude Haiku";
  return model;
}

export type AuthContext = {
  userId: string | null;
  userPlan: "free" | "student" | "premium";
  model: string;
  supabaseConfigured: boolean;
};

type AuthOptions = {
  /** Si false, ne vérifie pas le quota mensuel gratuit (phase outline). */
  checkMonthlyQuota?: boolean;
  rateLimitKeyPrefix?: string;
  ipLimit?: number;
};

export async function resolveGenerateAuth(
  req: NextRequest,
  options: AuthOptions = {}
): Promise<
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const {
    checkMonthlyQuota = true,
    rateLimitKeyPrefix = "generate",
    ipLimit = 5,
  } = options;

  const ip = getClientIp(req) || "unknown";
  const rl = rateLimit({
    key: `${rateLimitKeyPrefix}:ip:${ip}`,
    limit: ipLimit,
    windowMs: 60_000,
  });
  if (!rl.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Trop de requêtes en peu de temps. Réessaye dans ${rl.retryAfterSec}s.`,
        },
        { status: 429 }
      ),
    };
  }

  const supabaseConfigured =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let userId: string | null = null;
  let userPlan: "free" | "student" | "premium" = "free";
  let preferredModel: "haiku" | "sonnet" | "opus" | null = null;

  if (supabaseConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      // Mode invité : pas de compte requis, mais pas de sauvegarde en base.
      if (checkMonthlyQuota) {
        const anonMonth = rateLimit({
          key: `generate:anon-month:${ip}`,
          limit: FREE_MONTHLY_QUOTA,
          windowMs: 30 * 24 * 60 * 60 * 1000,
        });
        if (!anonMonth.ok) {
          return {
            ok: false,
            response: NextResponse.json(
              {
                error: `Limite de ${FREE_MONTHLY_QUOTA} fiches en mode invité (par appareil). Crée un compte gratuit pour sauvegarder ton historique.`,
                code: "quota_exceeded",
                used: FREE_MONTHLY_QUOTA,
                limit: FREE_MONTHLY_QUOTA,
              },
              { status: 402 }
            ),
          };
        }
      }
    } else {
    userId = user.id;

    const rlUser = rateLimit({
      key: `${rateLimitKeyPrefix}:user:${user.id}`,
      limit: 30,
      windowMs: 24 * 60 * 60 * 1000,
    });
    if (!rlUser.ok) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: `Limite journalière atteinte (30 requêtes/jour). Réessaye demain.`,
          },
          { status: 429 }
        ),
      };
    }

    type ProfileRow = {
      plan?: "free" | "student" | "premium" | null;
      preferred_model?: "haiku" | "sonnet" | "opus" | null;
    };
    let profile: ProfileRow | null = null;

    const fullRead = await supabase
      .from("profiles")
      .select("plan, preferred_model")
      .eq("id", user.id)
      .maybeSingle();
    if (fullRead.error && /preferred_model/i.test(fullRead.error.message)) {
      const fallback = await supabase
        .from("profiles")
        .select("plan")
        .eq("id", user.id)
        .maybeSingle();
      profile = (fallback.data as ProfileRow | null) ?? null;
    } else {
      profile = (fullRead.data as ProfileRow | null) ?? null;
    }

    userPlan = (profile?.plan as "free" | "student" | "premium") || "free";
    const canUsePreferredModel =
      userPlan === "premium" || isOpusUnlockedForTesting();
    preferredModel = canUsePreferredModel
      ? (profile?.preferred_model ?? null)
      : null;

    if (checkMonthlyQuota && userPlan === "free") {
      const startOfMonth = new Date();
      startOfMonth.setUTCDate(1);
      startOfMonth.setUTCHours(0, 0, 0, 0);

      const { count } = await supabase
        .from("generations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", startOfMonth.toISOString());

      const used = count ?? 0;
      if (used >= FREE_MONTHLY_QUOTA) {
        return {
          ok: false,
          response: NextResponse.json(
            {
              error: `Tu as atteint ta limite de ${FREE_MONTHLY_QUOTA} fiches gratuites ce mois-ci. Passe au plan Étudiant pour des fiches illimitées.`,
              code: "quota_exceeded",
              used,
              limit: FREE_MONTHLY_QUOTA,
            },
            { status: 402 }
          ),
        };
      }
    }
    }
  }

  const model = resolveGenerationModel(userPlan, preferredModel);

  return {
    ok: true,
    ctx: { userId, userPlan, model, supabaseConfigured },
  };
}

export type ParsedFile = {
  buffer: Buffer;
  base64: string;
  mediaType: string;
  isPdf: boolean;
  isImage: boolean;
};

export async function parseUploadedFile(
  file: unknown
): Promise<
  | { ok: true; file: ParsedFile }
  | { ok: false; response: NextResponse }
> {
  if (!(file instanceof File)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Aucun fichier reçu." },
        { status: 400 }
      ),
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Fichier vide." }, { status: 400 }),
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Fichier trop volumineux (max 10 Mo)." },
        { status: 400 }
      ),
    };
  }

  const mediaType = file.type;
  const isPdf = mediaType === "application/pdf";
  const isImage =
    mediaType === "image/png" ||
    mediaType === "image/jpeg" ||
    mediaType === "image/webp" ||
    mediaType === "image/gif";

  if (!isPdf && !isImage) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Format non supporté. Utilise un PDF ou une image (PNG, JPG, WEBP).",
        },
        { status: 400 }
      ),
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  return {
    ok: true,
    file: { buffer, base64, mediaType, isPdf, isImage },
  };
}

export function buildDocumentBlock(parsed: ParsedFile) {
  if (parsed.isPdf) {
    return {
      type: "document" as const,
      source: {
        type: "base64" as const,
        media_type: "application/pdf" as const,
        data: parsed.base64,
      },
    };
  }
  return {
    type: "image" as const,
    source: {
      type: "base64" as const,
      media_type: parsed.mediaType as
        | "image/png"
        | "image/jpeg"
        | "image/webp"
        | "image/gif",
      data: parsed.base64,
    },
  };
}

export function stripJsonFence(raw: string): string {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
  }
  return text;
}
