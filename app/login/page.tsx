"use client";

/**
 * /login — connexion / inscription par CODE OTP (6 ou 8 chiffres selon Supabase),
 * avec Google OAuth en alternative et un mini-formulaire mot de passe en
 * option discrète.
 *
 * Flow OTP :
 *   1. L'utilisateur saisit son email → on appelle signInWithOtp().
 *   2. On affiche une UI dédiée avec 8 cases (6 ou 8 chiffres remplis selon l’email).
 *   3. L'utilisateur tape le code reçu par email → verifyOtp(type: 'email').
 *   4. Sur succès : redirection vers `next` (par défaut /generate).
 *
 * IMPORTANT côté Supabase : pour que l'email contienne BIEN le code et pas
 * juste un lien, le template "Magic Link" (ou "OTP") dans
 * Authentication → Email Templates doit inclure `{{ .Token }}`.
 * Voir l'encadré « Lien email ou code ne marche pas ? » en bas de page ou
 * `supabase/email-templates/README.md`.
 */

import { useState, useEffect, useRef, Suspense, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/auth/safe-next";
import Logo from "@/app/components/Logo";
import { track } from "@/lib/analytics";
import {
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  RotateCw,
  KeyRound,
} from "lucide-react";

/** Nombre de cases à l’écran (Supabase envoie souvent 8 chiffres depuis ~2024). */
const OTP_INPUT_SLOTS = 8;

/** Longueurs de jeton acceptées côté API Supabase. */
function isValidOtpToken(token: string): boolean {
  return /^\d{6}$/.test(token) || /^\d{8}$/.test(token);
}

type Mode = "signin" | "signup";
type Step = "email" | "code";

/** Traduit les erreurs Supabase en français (court et clair). */
function translateError(raw: string): string {
  const msg = raw.toLowerCase();
  if (msg.includes("invalid login credentials")) {
    return "Email ou mot de passe incorrect.";
  }
  if (msg.includes("token has expired") || msg.includes("expired")) {
    return "Ce code a expiré. Demande-en un nouveau.";
  }
  if (
    msg.includes("invalid token") ||
    msg.includes("token is invalid") ||
    msg.includes("otp_expired") ||
    msg.includes("invalid otp")
  ) {
    return "Code incorrect. Vérifie le code (6 ou 8 chiffres) reçu par email.";
  }
  if (msg.includes("email not confirmed")) {
    return "Ton email n'est pas encore confirmé.";
  }
  if (msg.includes("user already registered") || msg.includes("already been registered")) {
    return "Un compte existe déjà avec cet email. Connecte-toi.";
  }
  if (msg.includes("password should be at least")) {
    return "Le mot de passe doit contenir au moins 6 caractères.";
  }
  if (msg.includes("unable to validate email") || msg.includes("invalid email")) {
    return "Cette adresse email n'est pas valide.";
  }
  if (msg.includes("rate limit") || msg.includes("too many")) {
    return "Trop d'essais. Réessaie dans quelques minutes.";
  }
  if (msg.includes("signups not allowed")) {
    return "Les inscriptions sont temporairement désactivées.";
  }
  return raw;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = useMemo(
    () => safeNextPath(searchParams.get("next")),
    [searchParams]
  );
  const initialMode: Mode =
    searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Cooldown anti-spam pour le bouton "Renvoyer un code"
  const [cooldown, setCooldown] = useState(0);

  // Option discrète : email + mot de passe (replié par défaut)
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  // Erreurs renvoyées depuis /auth/callback (OAuth, lien magique, etc.)
  useEffect(() => {
    const err = searchParams.get("error");
    const reason = searchParams.get("reason");
    const detail = searchParams.get("detail");
    const detailText = detail
      ? (() => {
          try {
            return decodeURIComponent(detail);
          } catch {
            return detail;
          }
        })()
      : null;

    if (err === "auth_failed") {
      setError(
        "La connexion a échoué. Réessaie ou utilise une autre méthode."
      );
      return;
    }
    if (err === "oauth") {
      setError(
        detailText
          ? `Connexion interrompue : ${detailText}`
          : "La connexion OAuth a échoué. Réessaie."
      );
      return;
    }
    if (err === "callback_failed") {
      if (reason === "pkce_missing_verifier") {
        setError(
          "Ce lien ne fonctionne pas sur cet appareil ou ce navigateur. Ouvre le lien sur le même appareil où tu as demandé le code, ou saisis plutôt le code reçu par email (6 ou 8 chiffres)."
        );
        return;
      }
      if (reason === "implicit_parse_failed") {
        setError(
          "Impossible de finaliser la connexion depuis ce lien. Réessaie ou utilise le code reçu par email (6 ou 8 chiffres)."
        );
        return;
      }
      setError(
        detailText
          ? `Connexion impossible : ${detailText}`
          : "Connexion impossible depuis le lien reçu par email. Demande un nouveau code ou réessaie."
      );
    }
  }, [searchParams]);

  // Cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const resetMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep("email");
    setCode("");
    resetMessages();
  };

  // ---------- Étape 1 : envoyer le code OTP ----------
  const sendOtp = async (opts?: { silent?: boolean }) => {
    resetMessages();
    const value = email.trim();
    if (!isValidEmail(value)) {
      setError("Cette adresse email n'est pas valide.");
      return false;
    }
    setLoadingAction(opts?.silent ? "resend" : "send-otp");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: value,
        options: {
          // En mode signin on n'autorise pas la création, ça affiche un
          // message plus clair quand un email inconnu est saisi.
          shouldCreateUser: mode === "signup",
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (error) throw error;
      setStep("code");
      setCode("");
      setCooldown(60);
      setSuccess(
        opts?.silent
          ? "Un nouveau code vient d'être envoyé."
          : "Code envoyé ! Regarde ta boîte mail (et tes spams)."
      );
      return true;
    } catch (e: unknown) {
      const raw = e instanceof Error ? e.message : "";
      // Cas particulier : signin avec un email inconnu
      if (mode === "signin" && raw.toLowerCase().includes("signups not allowed")) {
        setError(
          "Aucun compte n'existe avec cet email. Passe sur l'onglet « S'inscrire »."
        );
      } else {
        setError(raw ? translateError(raw) : "Impossible d'envoyer le code.");
      }
      return false;
    } finally {
      setLoadingAction(null);
    }
  };

  // ---------- Étape 2 : vérifier le code ----------
  const verifyCode = async (token: string) => {
    resetMessages();
    if (!isValidOtpToken(token)) {
      setError("Le code doit faire 6 ou 8 chiffres (comme dans l’email).");
      return;
    }
    setLoadingAction("verify");
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: "email",
      });
      if (error) throw error;
      if (mode === "signup") {
        track("signup_completed", { method: "otp" });
      }
      router.push(next);
      router.refresh();
    } catch (e: unknown) {
      setError(
        e instanceof Error ? translateError(e.message) : "Code incorrect."
      );
      setLoadingAction(null);
    }
  };

  // ---------- Google OAuth ----------
  const handleGoogle = async () => {
    resetMessages();
    setLoadingAction("google");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (error) throw error;
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? translateError(e.message)
          : "Impossible de se connecter avec Google."
      );
      setLoadingAction(null);
    }
  };

  // ---------- Option : email + mot de passe ----------
  const handlePasswordSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    resetMessages();
    if (!isValidEmail(email)) {
      setError("Cette adresse email n'est pas valide.");
      return;
    }
    if (mode === "signup") {
      if (password.length < 6) {
        setError("Le mot de passe doit contenir au moins 6 caractères.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Les deux mots de passe ne sont pas identiques.");
        return;
      }
    } else if (!password) {
      setError("Renseigne ton mot de passe.");
      return;
    }

    setLoadingAction("password");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.push(next);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        });
        if (error) throw error;
        track("signup_completed", { method: "password" });
        if (data.session) {
          router.push(next);
          router.refresh();
          return;
        }
        setSuccess(
          "Compte créé ! Vérifie ta boîte mail pour confirmer ton inscription."
        );
        setPassword("");
        setConfirmPassword("");
      }
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? translateError(e.message)
          : mode === "signin"
            ? "Connexion impossible."
            : "Inscription impossible."
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResetPassword = async () => {
    resetMessages();
    if (!isValidEmail(email)) {
      setError("Renseigne d'abord ton email pour recevoir le lien.");
      return;
    }
    setLoadingAction("reset");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      });
      if (error) throw error;
      setSuccess(
        "Email envoyé ! Suis le lien reçu pour réinitialiser ton mot de passe."
      );
    } catch (e: unknown) {
      setError(
        e instanceof Error
          ? translateError(e.message)
          : "Impossible d'envoyer l'email de réinitialisation."
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const isLoading = loadingAction !== null;

  return (
    <div className="max-w-md mx-auto px-6 py-12 sm:py-16">
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <Logo size={56} />
        </div>
        <h1 className="text-3xl font-bold text-app">
          {mode === "signup" ? "Créer un compte" : "Connexion à FicheIA"}
        </h1>
        <p className="text-muted mt-2">
          {mode === "signup"
            ? "Crée ton compte pour sauvegarder tes fiches et retrouver ton historique."
            : "Connecte-toi pour sauvegarder ton historique, tes dossiers et le partage. La génération reste possible sans compte."}
        </p>
      </div>

      {/* Onglets Connexion / Inscription */}
      <div
        className="mb-6 grid grid-cols-2 gap-1 rounded-2xl p-1"
        style={{ backgroundColor: "var(--c-surface-2)" }}
      >
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className="relative rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors"
          style={{
            backgroundColor:
              mode === "signin" ? "var(--c-surface)" : "transparent",
            color:
              mode === "signin" ? "var(--c-primary)" : "var(--c-text-muted)",
            boxShadow: mode === "signin" ? "0 1px 2px rgba(0,0,0,0.05)" : undefined,
          }}
        >
          Se connecter
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className="relative rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors"
          style={{
            backgroundColor:
              mode === "signup" ? "var(--c-surface)" : "transparent",
            color:
              mode === "signup" ? "var(--c-primary)" : "var(--c-text-muted)",
            boxShadow: mode === "signup" ? "0 1px 2px rgba(0,0,0,0.05)" : undefined,
          }}
        >
          S&apos;inscrire
        </button>
      </div>

      <div
        className="rounded-2xl border bg-surface p-6 sm:p-8 shadow-sm"
        style={{ borderColor: "var(--c-border)" }}
      >
        {/* Bouton Google (commun aux deux onglets) */}
        <motion.button
          onClick={handleGoogle}
          disabled={isLoading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="w-full inline-flex items-center justify-center gap-3 rounded-xl border bg-surface px-4 py-3 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50 transition-colors"
          style={{
            borderColor: "var(--c-border-strong)",
            color: "var(--c-text)",
          }}
        >
          {loadingAction === "google" ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          {mode === "signup" ? "S'inscrire avec Google" : "Continuer avec Google"}
        </motion.button>

        <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-soft">
          <div className="h-px flex-1" style={{ backgroundColor: "var(--c-border)" }} />
          ou par email
          <div className="h-px flex-1" style={{ backgroundColor: "var(--c-border)" }} />
        </div>

        {/* ====== FLOW OTP ====== */}
        <AnimatePresence mode="wait" initial={false}>
          {step === "email" ? (
            <motion.form
              key="email-step"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              onSubmit={(e) => {
                e.preventDefault();
                void sendOtp();
              }}
              className="space-y-3"
            >
              <EmailField value={email} onChange={setEmail} disabled={isLoading} />

              <motion.button
                type="submit"
                disabled={isLoading || !email.trim()}
                whileHover={!isLoading ? { scale: 1.01 } : undefined}
                whileTap={!isLoading ? { scale: 0.98 } : undefined}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-shadow"
              >
                {loadingAction === "send-otp" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Envoi du code…
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    {mode === "signup"
                      ? "Recevoir mon code par email"
                      : "Recevoir un code de connexion"}
                  </>
                )}
              </motion.button>

              <p className="text-xs text-soft text-center pt-1">
                On t&apos;envoie un <strong>code par email</strong> (souvent{" "}
                <strong>8 chiffres</strong>, parfois 6 selon ton projet Supabase).
                Pas de mot de passe à retenir.
              </p>
            </motion.form>
          ) : (
            <motion.div
              key="code-step"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <div
                className="rounded-xl border p-4 flex items-start gap-3"
                style={{
                  backgroundColor: "var(--c-primary-soft)",
                  borderColor: "var(--c-primary)",
                }}
              >
                <ShieldCheck
                  className="w-5 h-5 flex-shrink-0 mt-0.5"
                  style={{ color: "var(--c-primary)" }}
                />
                <div className="text-sm" style={{ color: "var(--c-primary-hover)" }}>
                  <p className="font-semibold">Vérifie ta boîte mail</p>
                  <p className="text-xs mt-1 break-all opacity-90">
                    Code envoyé à <strong>{email}</strong>. Il expire dans 10 min.
                  </p>
                </div>
              </div>

              <OtpInput
                slots={OTP_INPUT_SLOTS}
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setError(null);
                  if (v.length === 6 || v.length === 8) {
                    void verifyCode(v);
                  }
                }}
                disabled={isLoading}
              />

              <motion.button
                onClick={() => verifyCode(code)}
                disabled={isLoading || !isValidOtpToken(code)}
                whileHover={
                  !isLoading && isValidOtpToken(code) ? { scale: 1.01 } : undefined
                }
                whileTap={
                  !isLoading && isValidOtpToken(code) ? { scale: 0.98 } : undefined
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-shadow"
              >
                {loadingAction === "verify" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Vérification…
                  </>
                ) : (
                  "Valider le code"
                )}
              </motion.button>

              <div className="flex items-center justify-between text-xs gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                    resetMessages();
                  }}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 text-muted hover:text-app transition-colors disabled:opacity-50"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Modifier l&apos;email
                </button>
                <button
                  type="button"
                  onClick={() => void sendOtp({ silent: true })}
                  disabled={isLoading || cooldown > 0}
                  className="inline-flex items-center gap-1 text-muted hover:text-app transition-colors disabled:opacity-50"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {cooldown > 0
                    ? `Renvoyer dans ${cooldown}s`
                    : loadingAction === "resend"
                      ? "Envoi…"
                      : "Renvoyer un code"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages d'état */}
        <AnimatePresence>
          {error && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 flex gap-2 text-red-700 text-sm"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>{error}</p>
            </motion.div>
          )}
          {success && (
            <motion.div
              key="ok"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 flex gap-2 text-green-700 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>{success}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ====== Option discrète : mot de passe ====== */}
        <div className="mt-6 border-t pt-4" style={{ borderColor: "var(--c-border)" }}>
          {!showPasswordForm ? (
            <button
              type="button"
              onClick={() => {
                setShowPasswordForm(true);
                resetMessages();
              }}
              className="w-full flex items-center justify-center gap-2 text-xs text-muted hover:text-app transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              Préférer un mot de passe ?
            </button>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-2">
              <p className="text-xs text-muted">
                {mode === "signin"
                  ? "Connecte-toi avec ton ancien mot de passe."
                  : "Crée un mot de passe (6 caractères mini)."}
              </p>
              <PasswordField
                value={password}
                onChange={setPassword}
                show={showPassword}
                onToggle={() => setShowPassword((s) => !s)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                label="Mot de passe"
              />
              {mode === "signup" && (
                <PasswordField
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  show={showPassword}
                  onToggle={() => setShowPassword((s) => !s)}
                  autoComplete="new-password"
                  label="Confirmer le mot de passe"
                />
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-app text-app border px-3 py-2 text-xs font-semibold hover:bg-surface-2 disabled:opacity-50 transition-colors"
                  style={{ borderColor: "var(--c-border-strong)" }}
                >
                  {loadingAction === "password" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : mode === "signin" ? (
                    "Se connecter"
                  ) : (
                    "Créer le compte"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasswordForm(false)}
                  className="px-3 py-2 text-xs text-soft hover:text-app transition-colors"
                >
                  Annuler
                </button>
              </div>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={isLoading}
                  className="text-xs text-soft hover:text-app transition-colors"
                >
                  {loadingAction === "reset"
                    ? "Envoi…"
                    : "Mot de passe oublié ?"}
                </button>
              )}
            </form>
          )}
        </div>
      </div>

      <details className="mt-8 max-w-md mx-auto rounded-xl border px-4 py-3 text-left text-xs text-soft" style={{ borderColor: "var(--c-border)" }}>
        <summary className="cursor-pointer font-semibold text-muted list-none flex items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          <span>Lien email ou code ne marche pas ?</span>
          <span className="text-soft" aria-hidden>
            ▼
          </span>
        </summary>
        <div className="mt-3 space-y-3 text-soft leading-relaxed">
          <p>
            <strong className="text-app">Code par email</strong> — Dans le
            dashboard Supabase :{" "}
            <strong>Authentication → Email Templates → Magic Link</strong>.
            Le corps HTML doit afficher <code className="text-[11px] bg-surface-2 px-1 rounded">{`{{ .Token }}`}</code>{" "}
            (sinon l’email ne contient qu’un lien). Copie le modèle depuis{" "}
            <code className="text-[11px]">supabase/email-templates/magic-link.html</code>.
          </p>
          <p>
            <strong className="text-app">URLs autorisées</strong> —{" "}
            <strong>Authentication → URL Configuration</strong> :{" "}
            <strong>Site URL</strong> ={" "}
            <code className="text-[11px]">http://localhost:3000</code> en local
            ou ton URL de prod. Sous <strong>Redirect URLs</strong>, ajoute au
            minimum{" "}
            <code className="text-[11px] break-all">http://localhost:3000/**</code>{" "}
            et <code className="text-[11px] break-all">https://ton-domaine.com/**</code>{" "}
            (et <code className="text-[11px]">https://*.vercel.app/**</code> si
            besoin des previews).
          </p>
          <p>
            <strong className="text-app">Lien « Se connecter en un clic »</strong>{" "}
            — Fonctionne surtout si tu l’ouvres sur le{" "}
            <strong>même appareil et le même navigateur</strong> que celui où tu
            as demandé le code (flux PKCE). Sinon, saisis le code (6 ou 8 chiffres)
            dans l’app.
          </p>
        </div>
      </details>

      <p className="mt-6 text-center text-xs text-soft">
        En te connectant, tu acceptes nos conditions d&apos;utilisation et notre
        politique de confidentialité.
      </p>
    </div>
  );
}

/* ====================================================================== */
/*  OTP Input — N cases (8 par défaut), paste, backspace                  */
/* ====================================================================== */

function OtpInput({
  slots,
  value,
  onChange,
  disabled,
}: {
  slots: number;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const lastIdx = slots - 1;

  const setDigitAt = (idx: number, digit: string) => {
    const chars = value.padEnd(slots, " ").split("");
    chars[idx] = digit;
    onChange(chars.join("").replace(/\s/g, "").slice(0, slots));
  };

  const handleChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) return;
    if (clean.length === 1) {
      setDigitAt(idx, clean);
      if (idx < lastIdx) inputsRef.current[idx + 1]?.focus();
    } else {
      const next = (value.slice(0, idx) + clean)
        .slice(0, slots)
        .padEnd(value.length, "");
      onChange(next.slice(0, slots));
      const last = Math.min(idx + clean.length, lastIdx);
      inputsRef.current[last]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const chars = value.padEnd(slots, " ").split("");
      if (chars[idx] && chars[idx].trim()) {
        chars[idx] = "";
        onChange(chars.join("").replace(/\s/g, ""));
      } else if (idx > 0) {
        chars[idx - 1] = "";
        onChange(chars.join("").replace(/\s/g, ""));
        inputsRef.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < lastIdx) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, slots);
    if (text) {
      e.preventDefault();
      onChange(text);
      const last = Math.min(text.length, slots) - 1;
      inputsRef.current[last]?.focus();
    }
  };

  return (
    <div
      className="flex flex-wrap gap-1.5 sm:gap-2 justify-center max-w-md mx-auto"
      role="group"
      aria-label={`Code à ${slots} chiffres maximum`}
    >
      {Array.from({ length: slots }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{1}"
          maxLength={1}
          value={value[i] ?? ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          disabled={disabled}
          className="w-9 h-11 sm:w-10 sm:h-12 md:w-11 md:h-13 rounded-xl border bg-surface text-center text-lg sm:text-xl font-bold focus:outline-none focus:ring-2 transition-colors disabled:opacity-50"
          style={{
            borderColor: value[i]
              ? "var(--c-primary)"
              : "var(--c-border-strong)",
            color: "var(--c-text)",
          }}
        />
      ))}
    </div>
  );
}

/* ====================================================================== */
/*  Petits champs                                                          */
/* ====================================================================== */

function EmailField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-app">Adresse email</span>
      <div className="mt-1 relative">
        <Mail
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5"
          style={{ color: "var(--c-text-soft)" }}
        />
        <input
          type="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete="email"
          placeholder="prenom@exemple.fr"
          disabled={disabled}
          className="w-full rounded-xl border bg-surface pl-10 pr-3 py-3 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 transition-colors"
          style={{
            borderColor: "var(--c-border-strong)",
            color: "var(--c-text)",
          }}
        />
      </div>
    </label>
  );
}

function PasswordField({
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
  label = "Mot de passe",
}: {
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete: string;
  label?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="mt-1 relative">
        <Lock
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
          style={{ color: "var(--c-text-soft)" }}
        />
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete={autoComplete}
          placeholder="••••••••"
          className="w-full rounded-xl border bg-surface pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 transition-colors"
          style={{
            borderColor: "var(--c-border-strong)",
            color: "var(--c-text)",
          }}
        />
        <button
          type="button"
          onClick={onToggle}
          tabIndex={-1}
          className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
          style={{ color: "var(--c-text-soft)" }}
          aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-6 py-16 text-center text-muted">
          Chargement…
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
