"use client";

/**
 * Callback auth (email magique, OAuth Google, réinitialisation MDP).
 *
 * Implémentation **côté client** : le Route Handler ne voit jamais le fragment
 * `#access_token=…` et l’échange PKCE a besoin du `code_verifier` présent dans
 * les cookies du **même navigateur** que celui qui a lancé le flux. Le client
 * `@supabase/ssr` parse l’URL (query + hash) au `initialize()` puis persiste la
 * session dans les cookies.
 */

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/auth/safe-next";
import { Loader2 } from "lucide-react";

const TOKEN_HASH_TYPES = [
  "email",
  "magiclink",
  "signup",
  "recovery",
  "invite",
  "email_change",
] as const;

type TokenHashType = (typeof TOKEN_HASH_TYPES)[number];

function isTokenHashType(t: string | null): t is TokenHashType {
  return !!t && TOKEN_HASH_TYPES.includes(t as TokenHashType);
}

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = useMemo(
    () => safeNextPath(searchParams.get("next")),
    [searchParams]
  );
  const [hint, setHint] = useState("Connexion en cours…");

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const supabase = createClient();

      const oauthError = searchParams.get("error");
      if (oauthError) {
        const desc =
          searchParams.get("error_description") || oauthError;
        router.replace(
          `/login?error=oauth&detail=${encodeURIComponent(desc)}`
        );
        return;
      }

      const token_hash = searchParams.get("token_hash");
      const typeRaw = searchParams.get("type");
      if (token_hash && isTokenHashType(typeRaw)) {
        setHint("Validation du lien…");
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash,
          type: typeRaw,
        });
        if (cancelled) return;
        if (error || !data.session) {
          router.replace(
            `/login?error=callback_failed&detail=${encodeURIComponent(
              error?.message ?? "session"
            )}`
          );
          return;
        }
        router.replace(next);
        router.refresh();
        return;
      }

      setHint("Finalisation de la session…");
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (cancelled) return;

      if (session) {
        router.replace(next);
        router.refresh();
        return;
      }

      const hasCode = !!searchParams.get("code");
      const hasImplicit =
        typeof window !== "undefined" &&
        /access_token|refresh_token/.test(window.location.hash);

      let reason = "no_session";
      if (hasCode) reason = "pkce_missing_verifier";
      else if (hasImplicit) reason = "implicit_parse_failed";

      const detail =
        sessionError?.message ??
        (hasCode
          ? "Lien ouvert sur un autre appareil ou navigateur, ou session expirée."
          : undefined);

      const q = new URLSearchParams();
      q.set("error", "callback_failed");
      q.set("reason", reason);
      if (detail) q.set("detail", detail);
      router.replace(`/login?${q.toString()}`);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [router, searchParams, next]);

  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center gap-4 px-6">
      <Loader2 className="w-10 h-10 animate-spin text-muted" aria-hidden />
      <p className="text-sm text-muted text-center">{hint}</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-4 px-6">
          <Loader2 className="w-10 h-10 animate-spin text-muted" aria-hidden />
          <p className="text-sm text-muted">Chargement…</p>
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
