"use client";

/**
 * CookieBanner — bandeau RGPD en bas d'écran.
 *
 * Comportement :
 *   - Apparaît avec une animation slide-up à la première visite.
 *   - Stocke le choix dans `localStorage` (clé `ficheia:cookie-consent`).
 *   - Émet un événement custom `ficheia:consent-changed` pour que
 *     les autres composants (ex: AnalyticsProvider) puissent réagir
 *     immédiatement sans recharger la page.
 *
 * Valeurs stockées (JSON sérialisé) :
 *   { essential: true, analytics: boolean, timestamp: number }
 *
 * L'utilisateur peut revenir sur son choix via la page /legal/cookies.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, X, Check, Shield, BarChart3 } from "lucide-react";

export const CONSENT_KEY = "ficheia:cookie-consent";
export const CONSENT_EVENT = "ficheia:consent-changed";

export type CookieConsent = {
  essential: true;
  analytics: boolean;
  timestamp: number;
};

/** Lit le consentement depuis localStorage (ou null si pas encore donné). */
export function readConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsent> & {
      analytics?: unknown;
    };
    if (typeof parsed.analytics === "boolean") {
      return {
        essential: true,
        analytics: parsed.analytics,
        timestamp: typeof parsed.timestamp === "number" ? parsed.timestamp : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Écrit le consentement et dispatch l'événement custom. */
function writeConsent(c: Omit<CookieConsent, "timestamp">) {
  const value: CookieConsent = { ...c, timestamp: Date.now() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    // localStorage peut planter (mode privé Safari, quota plein…)
  }
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
  } catch {}
}

export default function CookieBanner() {
  // visible = pas encore décidé. On part de `false` pour éviter de flasher
  // le bandeau aux users qui ont déjà répondu.
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(true);

  useEffect(() => {
    const existing = readConsent();
    if (!existing) setVisible(true);
  }, []);

  const accept = () => {
    writeConsent({ essential: true, analytics: true });
    setVisible(false);
  };

  const refuse = () => {
    writeConsent({ essential: true, analytics: false });
    setVisible(false);
  };

  const saveCustom = () => {
    writeConsent({ essential: true, analytics: analyticsOn });
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-0 left-0 right-0 z-50 p-3 sm:p-4 pointer-events-none"
        >
          <div
            className="pointer-events-auto max-w-3xl mx-auto rounded-2xl border shadow-xl backdrop-blur-md p-4 sm:p-5"
            style={{
              backgroundColor: "color-mix(in srgb, var(--c-surface) 92%, transparent)",
              borderColor: "var(--c-border)",
            }}
            role="dialog"
            aria-live="polite"
            aria-label="Bandeau de consentement aux cookies"
          >
            <div className="flex items-start gap-3">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl flex-shrink-0"
                style={{
                  backgroundColor: "var(--c-primary-soft)",
                  color: "var(--c-primary)",
                }}
              >
                <Cookie className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-app">
                  Petite question cookies 🍪
                </p>
                <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                  On utilise des cookies <strong>essentiels</strong> pour faire
                  fonctionner l&apos;app (connexion, abonnement), et des cookies
                  d&apos;<strong>analyse</strong> pour comprendre comment tu
                  nous utilises (Plausible, anonymisé, sans tracking
                  publicitaire). Tu peux refuser, ça reste cool.
                  <Link
                    href="/legal/cookies"
                    className="ml-1 underline hover:no-underline"
                    style={{ color: "var(--c-primary)" }}
                  >
                    Politique des cookies
                  </Link>
                </p>

                {/* Toggles détaillés (mode "Personnaliser") */}
                <AnimatePresence>
                  {showDetails && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: "var(--c-border)" }}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-soft" />
                            <div>
                              <p className="text-xs font-semibold text-app">
                                Cookies essentiels
                              </p>
                              <p className="text-[11px] text-muted">
                                Connexion, panier d&apos;abonnement. Obligatoires.
                              </p>
                            </div>
                          </div>
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: "var(--c-surface-2)",
                              color: "var(--c-text-muted)",
                            }}
                          >
                            <Check className="w-3 h-3" /> Toujours actif
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-soft" />
                            <div>
                              <p className="text-xs font-semibold text-app">
                                Analyse anonyme (Plausible)
                              </p>
                              <p className="text-[11px] text-muted">
                                Nous aide à améliorer l&apos;app. Aucune pub.
                              </p>
                            </div>
                          </div>
                          <Toggle
                            checked={analyticsOn}
                            onChange={setAnalyticsOn}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Boutons d'action */}
                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                  {!showDetails ? (
                    <>
                      <button
                        onClick={accept}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-primary px-4 py-2 text-xs font-semibold text-white shadow-md hover:shadow-lg transition-all"
                      >
                        <Check className="w-3.5 h-3.5" /> Accepter
                      </button>
                      <button
                        onClick={refuse}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium hover:bg-surface-2 transition-colors"
                        style={{ borderColor: "var(--c-border-strong)" }}
                      >
                        Refuser
                      </button>
                      <button
                        onClick={() => setShowDetails(true)}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-muted hover:text-app hover:bg-surface-2 transition-colors"
                      >
                        Personnaliser
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={saveCustom}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-primary px-4 py-2 text-xs font-semibold text-white shadow-md hover:shadow-lg transition-all"
                      >
                        <Check className="w-3.5 h-3.5" /> Enregistrer mes choix
                      </button>
                      <button
                        onClick={() => setShowDetails(false)}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium hover:bg-surface-2 transition-colors"
                        style={{ borderColor: "var(--c-border-strong)" }}
                      >
                        Retour
                      </button>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={refuse}
                aria-label="Fermer le bandeau (refuse les cookies analytiques)"
                className="flex-shrink-0 p-1 rounded-full text-soft hover:text-app hover:bg-surface-2 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="relative inline-flex items-center w-10 h-5 rounded-full transition-colors flex-shrink-0"
      style={{
        backgroundColor: checked ? "var(--c-primary)" : "var(--c-border-strong)",
      }}
      aria-pressed={checked}
      aria-label="Cookies analytiques"
    >
      <span
        className="inline-block w-4 h-4 rounded-full bg-white shadow transform transition-transform"
        style={{ transform: checked ? "translateX(22px)" : "translateX(2px)" }}
      />
    </button>
  );
}
