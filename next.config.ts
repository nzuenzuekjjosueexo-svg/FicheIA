import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Autorise next/image à servir les avatars Google (cas OAuth)
   * et autres providers usuels. Sans ça, <Image> jette une erreur
   * "hostname not configured".
   */
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },

  /**
   * Headers de sécurité minimaux — bonne hygiène pour la prod.
   * Tu peux les renforcer plus tard (CSP, HSTS via Vercel…).
   */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

/**
 * --------------------------------------------------------------------
 *  SENTRY (optionnel) — à activer après `npm install @sentry/nextjs`.
 * --------------------------------------------------------------------
 *  Pour activer Sentry, décommente le bloc ci-dessous et installe
 *  `@sentry/nextjs`. Voir sentry.client.config.ts pour la suite.
 *
 *  Tant que Sentry n'est pas configuré, on exporte la config directe.
 *
 *  import { withSentryConfig } from "@sentry/nextjs";
 *
 *  export default withSentryConfig(nextConfig, {
 *    // Pour l'upload des sourcemaps :
 *    org: "ton-org-sentry",
 *    project: "ficheia",
 *    silent: !process.env.CI,
 *    widenClientFileUpload: true,
 *    reactComponentAnnotation: { enabled: true },
 *    hideSourceMaps: true,
 *    disableLogger: true,
 *  });
 */

export default nextConfig;
