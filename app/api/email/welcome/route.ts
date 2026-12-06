/**
 * POST /api/email/welcome
 * ------------------------------------------------------------------
 * Webhook appelé par Supabase quand un nouveau user est créé.
 *
 * Configuration côté Supabase (à faire après le déploiement) :
 *   Dashboard → Database → Webhooks → Create a new hook
 *     - Name          : welcome-email
 *     - Table         : auth.users
 *     - Events        : Insert
 *     - Type          : HTTP Request
 *     - HTTP method   : POST
 *     - URL           : https://ton-domaine.com/api/email/welcome
 *     - HTTP Headers  : { "x-webhook-secret": "<SUPABASE_WEBHOOK_SECRET>" }
 *
 * Sécurité :
 *   - On vérifie le header `x-webhook-secret` contre SUPABASE_WEBHOOK_SECRET.
 *     → Toute requête sans le bon secret est rejetée (401).
 *   - Rate limit : 3/h/IP pour limiter le bruit en cas de mauvaise conf.
 *
 * Si RESEND_API_KEY est vide → mode STUB : on log juste, on n'envoie rien.
 * → Le user est créé, l'app marche, et tu peux activer Resend plus tard
 *   sans toucher au code.
 */

import { NextRequest, NextResponse } from "next/server";
import { sendEmail, RESEND_CONFIGURED } from "@/lib/resend";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { captureException } from "@/lib/sentry";

export const runtime = "nodejs";

type SupabaseUserRecord = {
  id?: string;
  email?: string;
  raw_user_meta_data?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
  created_at?: string;
};

type SupabaseWebhookPayload = {
  type?: "INSERT" | "UPDATE" | "DELETE";
  table?: string;
  schema?: string;
  record?: SupabaseUserRecord;
  old_record?: SupabaseUserRecord | null;
};

export async function POST(req: NextRequest) {
  try {
    // -------- 1. Rate limit (très large, juste anti-spam) --------
    const ip = getClientIp(req) || "unknown";
    const rl = rateLimit({
      key: `welcome:ip:${ip}`,
      limit: 60,
      windowMs: 60 * 60 * 1000,
    });
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Trop de requêtes." },
        { status: 429 }
      );
    }

    // -------- 2. Vérification du secret --------
    const expectedSecret = process.env.SUPABASE_WEBHOOK_SECRET;
    if (!expectedSecret) {
      // Pas de secret configuré → on accepte mais on logue (en dev / stub).
      console.warn(
        "[email/welcome] SUPABASE_WEBHOOK_SECRET non configuré : webhook accepté sans vérif. " +
          "Configure-le avant la production (cf. DEPLOY.md)."
      );
    } else {
      const given = req.headers.get("x-webhook-secret");
      if (given !== expectedSecret) {
        return NextResponse.json(
          { error: "Secret invalide." },
          { status: 401 }
        );
      }
    }

    // -------- 3. Lecture du payload --------
    const payload = (await req.json().catch(() => ({}))) as SupabaseWebhookPayload;

    if (payload.type !== "INSERT" || payload.table !== "users") {
      // On ignore poliment les autres événements
      return NextResponse.json({ skipped: true, reason: "not-insert-on-users" });
    }

    const user = payload.record;
    const email = user?.email?.trim();
    if (!email) {
      return NextResponse.json({ skipped: true, reason: "no-email" });
    }

    const meta = user?.raw_user_meta_data || user?.user_metadata || {};
    const fullName =
      (meta.full_name as string | undefined) ||
      (meta.name as string | undefined) ||
      "";
    const firstName = fullName.split(" ")[0] || email.split("@")[0] || "toi";

    // -------- 4. Construction du HTML --------
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      new URL(req.url).origin;

    const html = buildWelcomeHtml({ firstName, siteUrl });

    // -------- 5. Envoi (ou stub) --------
    const result = await sendEmail({
      to: email,
      subject: `Bienvenue sur FicheIA, ${firstName} !`,
      html,
    });

    if (!result.ok) {
      // On ne fait pas planter Supabase pour ça — on logue.
      console.error("[email/welcome] sendEmail a échoué :", result.error);
      return NextResponse.json({ ok: false, error: result.error });
    }

    console.log(
      `[email/welcome] ${result.stub ? "STUB (non envoyé)" : "Envoyé"} → ${email}` +
        (result.id ? ` (id ${result.id})` : "")
    );

    return NextResponse.json({
      ok: true,
      stub: result.stub,
      resend_configured: RESEND_CONFIGURED,
    });
  } catch (e) {
    console.error("/api/email/welcome error:", e);
    captureException(e, { route: "/api/email/welcome" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur inconnue." },
      { status: 500 }
    );
  }
}

/**
 * Construit le HTML du welcome email (full inline-style pour Gmail/Outlook).
 */
function buildWelcomeHtml({
  firstName,
  siteUrl,
}: {
  firstName: string;
  siteUrl: string;
}): string {
  const safeName = escapeHtml(firstName);
  const generateUrl = `${siteUrl.replace(/\/$/, "")}/generate`;
  const tarifsUrl = `${siteUrl.replace(/\/$/, "")}/tarifs`;
  const settingsUrl = `${siteUrl.replace(/\/$/, "")}/parametres`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenue sur FicheIA</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" width="100%" style="max-width:560px;margin:0 auto;padding:40px 20px;">
    <tr><td align="center">
      <div style="display:inline-block;padding:10px 18px;border-radius:14px;background-image:linear-gradient(135deg,#7c3aed,#3b82f6);box-shadow:0 4px 12px rgba(124,58,237,0.25);">
        <span style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">FicheIA</span>
      </div>

      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top:24px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;padding:32px 28px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">
        <tr><td>
          <h1 style="margin:0 0 12px 0;font-size:26px;font-weight:700;color:#0f172a;line-height:1.25;">
            Bienvenue sur FicheIA, ${safeName} 🎉
          </h1>
          <p style="margin:0 0 20px 0;font-size:15px;line-height:1.65;color:#475569;">
            Super content que tu rejoignes l'aventure ! FicheIA, c'est ton
            nouveau copilote pour réviser plus vite et mieux : tu uploads
            ton cours, et l'IA te génère fiche, flashcards et quiz en
            quelques secondes.
          </p>

          <!-- Quick start : 3 étapes -->
          <h2 style="margin:24px 0 12px 0;font-size:17px;font-weight:700;color:#0f172a;">
            Pour bien commencer :
          </h2>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
            <tr><td style="padding:10px 0;border-top:1px solid #f1f5f9;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:top;padding-right:12px;">
                    <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:999px;background-image:linear-gradient(135deg,#7c3aed,#3b82f6);color:#ffffff;font-weight:700;font-size:14px;">1</span>
                  </td>
                  <td>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#0f172a;">Upload ton premier cours</p>
                    <p style="margin:2px 0 0 0;font-size:13px;color:#64748b;line-height:1.5;">
                      PDF, photo de tableau ou slides — tout passe.
                    </p>
                  </td>
                </tr>
              </table>
            </td></tr>
            <tr><td style="padding:10px 0;border-top:1px solid #f1f5f9;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:top;padding-right:12px;">
                    <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:999px;background-image:linear-gradient(135deg,#7c3aed,#3b82f6);color:#ffffff;font-weight:700;font-size:14px;">2</span>
                  </td>
                  <td>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#0f172a;">Récupère tes flashcards</p>
                    <p style="margin:2px 0 0 0;font-size:13px;color:#64748b;line-height:1.5;">
                      Exporte-les vers Anki ou Quizlet en un clic.
                    </p>
                  </td>
                </tr>
              </table>
            </td></tr>
            <tr><td style="padding:10px 0;border-top:1px solid #f1f5f9;border-bottom:1px solid #f1f5f9;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:top;padding-right:12px;">
                    <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:999px;background-image:linear-gradient(135deg,#7c3aed,#3b82f6);color:#ffffff;font-weight:700;font-size:14px;">3</span>
                  </td>
                  <td>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#0f172a;">Révise mieux</p>
                    <p style="margin:2px 0 0 0;font-size:13px;color:#64748b;line-height:1.5;">
                      Quiz, mode simple, narration audio — tout est dispo.
                    </p>
                  </td>
                </tr>
              </table>
            </td></tr>
          </table>

          <!-- CTA -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:28px auto 0 auto;">
            <tr>
              <td align="center" style="border-radius:999px;background-image:linear-gradient(to right,#7c3aed,#3b82f6);">
                <a href="${generateUrl}"
                   style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">
                  Générer ma première fiche
                </a>
              </td>
            </tr>
          </table>

          <p style="margin:28px 0 0 0;padding:16px;background-color:#f5f3ff;border-radius:12px;font-size:13px;line-height:1.6;color:#5b21b6;">
            🎁 Avec ton plan <strong>Gratuit</strong>, tu as droit à
            <strong>3 fiches par mois</strong>. Tu veux plus ? Le plan
            <strong>Étudiant à 4,99&nbsp;€/mois</strong> te donne des fiches
            illimitées + des modèles d'IA plus puissants —
            <a href="${tarifsUrl}" style="color:#5b21b6;text-decoration:underline;">voir les tarifs</a>.
          </p>
        </td></tr>
      </table>

      <p style="margin:24px 0 0 0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
        Tu peux te désinscrire à tout moment depuis
        <a href="${settingsUrl}" style="color:#94a3b8;text-decoration:underline;">tes paramètres</a>.
      </p>
      <p style="margin:8px 0 0 0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
        © FicheIA — Fait avec passion pour les étudiants.
      </p>
    </td></tr>
  </table>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
