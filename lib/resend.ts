/**
 * Wrapper Resend (envoi d'emails transactionnels).
 *
 * On utilise un wrapper safe au cas où le package `resend` n'est pas
 * installé (mode stub). Tant que `RESEND_API_KEY` est vide, on log juste
 * l'email sans l'envoyer.
 *
 * Pour activer Resend en vrai :
 *   1. `npm install resend`
 *   2. Crée un compte sur https://resend.com (gratuit jusqu'à 3000 emails/mois)
 *   3. Onboard ton domaine (ou utilise onboarding@resend.dev en dev)
 *   4. Settings → API Keys → "Create API Key"
 *   5. Ajoute la clé dans `.env.local` et sur Vercel :
 *        RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx
 *        RESEND_FROM_EMAIL=FicheIA <hello@ton-domaine.com>
 *   6. Redéploie.
 */

export type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  /** Email "From" — fallback sur RESEND_FROM_EMAIL ou onboarding@resend.dev */
  from?: string;
};

export type SendEmailResult =
  | { ok: true; id: string | null; stub: boolean }
  | { ok: false; error: string };

export const RESEND_CONFIGURED = !!process.env.RESEND_API_KEY;

/**
 * Envoie un email transactionnel via Resend.
 *
 * - Si la clé n'est pas configurée OU si le package n'est pas installé,
 *   on logue le contenu (mode stub) et on renvoie `{ ok: true, stub: true }`.
 *   → Pratique pour ne pas casser la chaîne d'envoi en dev.
 * - Sinon, on appelle l'API Resend et on renvoie l'id du message.
 */
export async function sendEmail(p: SendEmailParams): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    p.from ||
    process.env.RESEND_FROM_EMAIL ||
    "FicheIA <onboarding@resend.dev>";

  if (!apiKey) {
    console.log(
      `[resend stub] Email NON envoyé (RESEND_API_KEY manquante).\n` +
        `   → to:      ${p.to}\n` +
        `   → from:    ${from}\n` +
        `   → subject: ${p.subject}`
    );
    return { ok: true, id: null, stub: true };
  }

  // Appel API direct via fetch — pas besoin du SDK pour un seul endpoint.
  // Avantage : zéro nouvelle dépendance à installer. Si tu préfères le SDK
  // officiel, remplace par `import { Resend } from "resend"`.
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [p.to],
        subject: p.subject,
        html: p.html,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[resend] erreur API :", res.status, body);
      return { ok: false, error: `Resend ${res.status}: ${body || "erreur"}` };
    }

    const data = (await res.json().catch(() => ({}))) as { id?: string };
    return { ok: true, id: data.id ?? null, stub: false };
  } catch (e) {
    console.error("[resend] erreur réseau :", e);
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Erreur Resend inconnue.",
    };
  }
}
