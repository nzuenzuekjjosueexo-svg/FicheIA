import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { captureException } from "@/lib/sentry";

/**
 * /api/simplify — reformule une fiche existante en version "Explain Like I'm 5".
 *
 * Entrée :  { fiche: string }            (markdown de la fiche actuelle)
 * Sortie :  { fiche: string }            (markdown reformulé en ultra-simple)
 *
 * Pourquoi un endpoint séparé plutôt qu'un re-upload du document :
 *   - C'est instantané (pas besoin de réanalyser un PDF / image)
 *   - C'est moins coûteux (modèle plus petit, prompt plus court)
 *   - On ne consomme pas le quota mensuel des fiches (c'est une variante)
 *
 * On utilise systématiquement Claude Haiku ici : la simplification est une
 * tâche stylistique, pas besoin de la puissance du modèle premium.
 */

export const runtime = "nodejs";
export const maxDuration = 30;

const SIMPLIFY_MODEL = "claude-haiku-4-5-20251001";

const SYSTEM_PROMPT = `Tu es un excellent vulgarisateur. On te donne une fiche de révision écrite en markdown.
Ta mission : reformuler cette fiche pour qu'un enfant de 12 ans la comprenne, sans rien sacrifier d'important.

Règles :
- Garde la structure markdown (titres ##/###, listes -, gras **...**).
- Garde le titre principal s'il y en a un, mais simplifie tout le reste.
- Phrases courtes (15 mots max), vocabulaire simple, exemples concrets, analogies.
- Tu peux utiliser des comparaisons du quotidien ("c'est comme si…").
- Aucun jargon : remplace les termes techniques par leur équivalent simple (et garde le terme entre parenthèses si vraiment nécessaire).
- Reste en français.
- Réponds UNIQUEMENT avec le markdown reformulé. Pas de commentaire, pas de \`\`\`.`;

export async function POST(req: NextRequest) {
  try {
    // Rate limit : 5 simplifications/min/IP (même budget que /generate)
    const ip = getClientIp(req) || "unknown";
    const rl = rateLimit({
      key: `simplify:ip:${ip}`,
      limit: 5,
      windowMs: 60_000,
    });
    if (!rl.ok) {
      return NextResponse.json(
        {
          error: `Trop de requêtes, réessaye dans ${rl.retryAfterSec}s.`,
        },
        { status: 429 }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Clé API Anthropic manquante côté serveur." },
        { status: 500 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      fiche?: string;
    };

    const fiche = (body.fiche || "").trim();
    if (!fiche) {
      return NextResponse.json(
        { error: "Aucune fiche fournie." },
        { status: 400 }
      );
    }
    if (fiche.length > 30_000) {
      return NextResponse.json(
        { error: "Fiche trop longue (max 30 000 caractères)." },
        { status: 400 }
      );
    }

    const anthropic = new Anthropic({ apiKey });
    const envOverride = process.env.ANTHROPIC_MODEL?.trim();
    const model = envOverride || SIMPLIFY_MODEL;

    const message = await anthropic.messages.create({
      model,
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Voici la fiche à reformuler en mode "expliqué simplement à un enfant de 12 ans" :\n\n${fiche}`,
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json(
        { error: "Réponse vide de l'IA." },
        { status: 502 }
      );
    }

    let simplified = textBlock.text.trim();
    if (simplified.startsWith("```")) {
      simplified = simplified
        .replace(/^```(?:markdown|md)?\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();
    }

    return NextResponse.json({ fiche: simplified });
  } catch (e: unknown) {
    console.error("Simplify API error:", e);
    captureException(e, { route: "/api/simplify" });
    const msg = e instanceof Error ? e.message : "Erreur inconnue.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
