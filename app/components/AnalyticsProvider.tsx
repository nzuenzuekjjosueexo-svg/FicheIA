"use client";

/**
 * AnalyticsProvider — charge Plausible **seulement** si :
 *   1. La variable `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` est définie.
 *   2. L'utilisateur a accepté les cookies analytics (cf. CookieBanner).
 *
 * Réagit en live aux changements de consentement via l'événement custom
 * `ficheia:consent-changed` dispatch par CookieBanner.
 */

import { useEffect, useState } from "react";
import PlausibleProvider from "next-plausible";
import {
  CONSENT_EVENT,
  readConsent,
  type CookieConsent,
} from "@/app/components/CookieBanner";

export default function AnalyticsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const [analyticsAllowed, setAnalyticsAllowed] = useState<boolean>(false);

  useEffect(() => {
    const consent = readConsent();
    setAnalyticsAllowed(!!consent?.analytics);

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<CookieConsent | null>).detail;
      setAnalyticsAllowed(!!detail?.analytics);
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  // Si Plausible n'est pas configuré OU l'user n'a pas consenti → pas de script.
  if (!domain || !analyticsAllowed) {
    return <>{children}</>;
  }

  return (
    <PlausibleProvider
      domain={domain}
      trackOutboundLinks
      taggedEvents
    >
      {children}
    </PlausibleProvider>
  );
}
