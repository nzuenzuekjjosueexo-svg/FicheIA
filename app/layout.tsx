import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { createClient } from "@/lib/supabase/server";
import Navbar from "@/app/components/Navbar";
import { ThemeProvider, themeScript } from "@/app/components/ThemeProvider";
import PageTransition from "@/app/components/PageTransition";
import Logo from "@/app/components/Logo";
import CookieBanner from "@/app/components/CookieBanner";
import AnalyticsProvider from "@/app/components/AnalyticsProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * URL de base utilisée pour construire les URLs absolues (Open Graph, etc.).
 * À définir dans `.env.local` et Vercel : NEXT_PUBLIC_SITE_URL=https://...
 * Fallback : http://localhost:3000 (pour le build et le dev local).
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "FicheIA — Tes fiches de révision en 30 secondes",
    template: "%s — FicheIA",
  },
  description:
    "Transforme n'importe quel cours (PDF, photo, slides) en fiche de révision, flashcards et quiz grâce à l'IA. Révise mieux, en moins de temps.",
  keywords: [
    "fiches de révision",
    "flashcards",
    "quiz",
    "IA",
    "étudiant",
    "révisions",
    "Claude",
    "intelligence artificielle",
    "anki",
    "PDF",
    "cours",
  ],
  authors: [{ name: "FicheIA" }],
  creator: "FicheIA",
  publisher: "FicheIA",
  applicationName: "FicheIA",
  category: "education",
  alternates: { canonical: "/" },
  openGraph: {
    title: "FicheIA — Tes fiches de révision en 30 secondes",
    description:
      "Transforme n'importe quel cours en fiche de révision + flashcards + quiz grâce à l'IA. Tout en français.",
    url: siteUrl,
    siteName: "FicheIA",
    locale: "fr_FR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FicheIA — Tes fiches de révision en 30 secondes",
    description:
      "Transforme n'importe quel cours en fiche de révision + flashcards + quiz grâce à l'IA.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Les fichiers app/opengraph-image.tsx & app/twitter-image.tsx sont
  // détectés automatiquement par Next.js — pas besoin de les déclarer ici.
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Récupère l'utilisateur connecté sans crasher si Supabase n'est pas
 * encore configuré (utile en dev local sans backend).
 */
async function getUserSafely() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUserSafely();

  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // Le data-theme initial est posé par le script inline ci-dessous AVANT
      // l'hydratation React, pour éviter le flash. `suppressHydrationWarning`
      // empêche React de râler car cet attribut est posé hors de son contrôle.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-app text-app">
        <ThemeProvider>
          <AnalyticsProvider>
            <Navbar user={user} />
            <main className="flex-1">
              <PageTransition>{children}</PageTransition>
            </main>
            <footer
              className="border-t py-6 text-sm text-muted"
              style={{ borderColor: "var(--c-border)" }}
            >
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 px-4 text-center">
                <div className="flex items-center gap-2.5">
                  <Logo size={22} animated={false} />
                  <span>© 2026 FicheIA — Fait avec passion pour les étudiants</span>
                </div>
                <span
                  className="hidden sm:inline text-soft"
                  aria-hidden="true"
                >
                  ·
                </span>
                <a
                  href="/legal/cookies"
                  className="hover:underline text-soft"
                >
                  Cookies
                </a>
              </div>
            </footer>
            <CookieBanner />
          </AnalyticsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
