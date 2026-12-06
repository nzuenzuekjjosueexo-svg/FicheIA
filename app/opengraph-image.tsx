/**
 * OG Image — image partagée quand le lien FicheIA est posté sur WhatsApp,
 * Discord, X, etc.
 *
 * Next.js détecte automatiquement ce fichier et génère l'URL :
 *   /opengraph-image
 * et l'ajoute aux balises <meta property="og:image"> du `<head>`.
 *
 * On utilise `ImageResponse` (Edge) qui compile du JSX en PNG via Satori.
 * → Pas besoin de fichier image statique, l'image suit l'identité visuelle.
 */

import { ImageResponse } from "next/og";

export const runtime = "edge";

// Taille standard recommandée par Facebook / Twitter / LinkedIn :
// 1200 × 630 (ratio 1.91:1)
export const alt = "FicheIA — Tes fiches de révision en 30 secondes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage:
            "linear-gradient(135deg, #7c3aed 0%, #6366f1 50%, #3b82f6 100%)",
          fontFamily: "Inter, system-ui, sans-serif",
          padding: 80,
          position: "relative",
        }}
      >
        {/* Cercles décoratifs en arrière-plan (effet blob) */}
        <div
          style={{
            position: "absolute",
            top: -100,
            right: -100,
            width: 380,
            height: 380,
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.12)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -120,
            left: -120,
            width: 420,
            height: 420,
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.08)",
            display: "flex",
          }}
        />

        {/* Logo dans une tuile blanche arrondie */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 140,
            height: 140,
            borderRadius: 32,
            background: "rgba(255, 255, 255, 0.18)",
            border: "2px solid rgba(255, 255, 255, 0.35)",
            marginBottom: 36,
          }}
        >
          {/* Glyphe : cahier ouvert + étincelle (cf. app/components/Logo.tsx) */}
          <svg width="84" height="84" viewBox="0 0 32 32" fill="none">
            <path
              d="M5 9 L15 11 L15 26 L5 24 Z"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d="M27 9 L17 11 L17 26 L27 24 Z"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d="M23 1.5 L24 4.5 L27 5.5 L24 6.5 L23 9.5 L22 6.5 L19 5.5 L22 4.5 Z"
              fill="#ffffff"
            />
          </svg>
        </div>

        {/* Wordmark */}
        <div
          style={{
            fontSize: 96,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: -3,
            lineHeight: 1,
            display: "flex",
          }}
        >
          FicheIA
        </div>

        {/* Tagline */}
        <div
          style={{
            marginTop: 28,
            fontSize: 38,
            fontWeight: 500,
            color: "rgba(255, 255, 255, 0.92)",
            textAlign: "center",
            lineHeight: 1.3,
            maxWidth: 900,
            display: "flex",
          }}
        >
          Tes fiches de révision en 30 secondes.
        </div>

        {/* Badges en bas */}
        <div
          style={{
            position: "absolute",
            bottom: 52,
            display: "flex",
            gap: 14,
            fontSize: 22,
            color: "rgba(255, 255, 255, 0.85)",
          }}
        >
          <div
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              display: "flex",
            }}
          >
            📄 Fiche
          </div>
          <div
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              display: "flex",
            }}
          >
            🧠 Flashcards
          </div>
          <div
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              display: "flex",
            }}
          >
            ✓ Quiz
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
