"use client";

import { useState } from "react";
import { Cookie, Check, X } from "lucide-react";
import { CONSENT_KEY, CONSENT_EVENT } from "@/app/components/CookieBanner";

/**
 * Bouton permettant de reset le consentement aux cookies pour faire
 * réapparaître le bandeau. Utilisé sur /legal/cookies.
 */
export default function CookieSettingsButton() {
  const [done, setDone] = useState<null | "reset" | "refused" | "accepted">(
    null
  );

  const reset = () => {
    try {
      localStorage.removeItem(CONSENT_KEY);
      window.dispatchEvent(
        new CustomEvent(CONSENT_EVENT, { detail: null })
      );
    } catch {}
    setDone("reset");
    setTimeout(() => window.location.reload(), 400);
  };

  const setAll = (analytics: boolean) => {
    try {
      const value = {
        essential: true,
        analytics,
        timestamp: Date.now(),
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
      window.dispatchEvent(
        new CustomEvent(CONSENT_EVENT, { detail: value })
      );
    } catch {}
    setDone(analytics ? "accepted" : "refused");
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2 pt-2">
      <button
        onClick={() => setAll(true)}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all"
      >
        <Check className="w-4 h-4" /> Accepter tous les cookies
      </button>
      <button
        onClick={() => setAll(false)}
        className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-surface-2 transition-colors"
        style={{ borderColor: "var(--c-border-strong)" }}
      >
        <X className="w-4 h-4" /> Refuser l&apos;analyse anonyme
      </button>
      <button
        onClick={reset}
        className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-app hover:bg-surface-2 transition-colors"
      >
        <Cookie className="w-4 h-4" /> Réafficher le bandeau
      </button>
      {done && (
        <span
          className="text-xs self-center"
          style={{ color: "var(--c-primary)" }}
        >
          ✓ Choix enregistré
        </span>
      )}
    </div>
  );
}
