"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  Check,
  Crown,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Loader2,
  Lock,
  LogOut,
  Palette,
  Sparkles,
  Trash2,
  User as UserIcon,
  Calendar,
  Users,
} from "lucide-react";
import type { Filiere, SchoolLevel } from "@/lib/fiche/types";
import { isSchoolFiliere } from "@/lib/fiche/parse";
import { createClient } from "@/lib/supabase/client";
import { THEMES, useTheme, type ThemeId } from "@/app/components/ThemeProvider";
import { usePlan, type Plan } from "@/lib/usePlan";

type Props = {
  email: string;
  avatarUrl: string | null;
  initialPlan: Plan;
  hasStripeCustomer: boolean;
  initialPreferredModel: PreferredModel;
  /** true si UNLOCK_OPUS_FOR_TESTING=true — ouvre le sélecteur de modèle hors Premium */
  opusUnlockedForTesting?: boolean;
};

export type PreferredModel = "auto" | "haiku" | "sonnet" | "opus";

export default function SettingsClient({
  email,
  avatarUrl,
  initialPlan,
  hasStripeCustomer,
  initialPreferredModel,
  opusUnlockedForTesting = false,
}: Props) {
  const router = useRouter();
  const { plan: livePlan, isLoading } = usePlan();
  const plan = isLoading ? initialPlan : livePlan;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-app">Paramètres</h1>
        <p className="text-muted mt-1">
          Ton compte, ton apparence et tes préférences.
        </p>
      </div>

      <ProfileSection
        email={email}
        avatarUrl={avatarUrl}
        plan={plan}
        hasStripeCustomer={hasStripeCustomer}
      />
      <ThemeSection />
      <PreferencesSection
        plan={plan}
        initialPreferredModel={initialPreferredModel}
        opusUnlockedForTesting={opusUnlockedForTesting}
      />
      <StudyProfileSection />
      <ReferralSection />
      <DangerSection
        onDeleted={() => router.push("/")}
        hasStripeCustomer={hasStripeCustomer}
        plan={plan}
      />
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  A. Profil                                                       */
/* ---------------------------------------------------------------- */

function ProfileSection({
  email,
  avatarUrl,
  plan,
  hasStripeCustomer,
}: {
  email: string;
  avatarUrl: string | null;
  plan: Plan;
  hasStripeCustomer: boolean;
}) {
  const [pwOpen, setPwOpen] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  const openPortal = async () => {
    setPortalError(null);
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || `Erreur ${res.status}`);
      window.location.href = data.url;
    } catch (e) {
      setPortalError(e instanceof Error ? e.message : "Erreur inconnue.");
      setPortalLoading(false);
    }
  };

  return (
    <Section
      icon={UserIcon}
      title="Profil"
      description="Tes infos personnelles et ton abonnement."
    >
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt=""
            width={64}
            height={64}
            className="rounded-full"
            unoptimized
          />
        ) : (
          <span className="w-16 h-16 rounded-full bg-gradient-primary-br text-white text-xl font-bold flex items-center justify-center">
            {email.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-muted">Email</p>
          <p className="font-semibold text-app truncate">{email}</p>
        </div>
        <PlanBadge plan={plan} />
      </div>

      <div className="flex flex-wrap gap-2 pt-2">
        {plan === "free" ? (
          <Link
            href="/tarifs"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all"
          >
            <Sparkles className="w-4 h-4" /> Passer à un plan payant
          </Link>
        ) : hasStripeCustomer ? (
          <button
            onClick={openPortal}
            disabled={portalLoading}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-60 transition-all"
          >
            {portalLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CreditCard className="w-4 h-4" />
            )}
            Gérer mon abonnement
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        ) : (
          <Link
            href="/tarifs"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all"
          >
            <Sparkles className="w-4 h-4" /> Choisir un plan
          </Link>
        )}
        <button
          onClick={() => setPwOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium hover:bg-surface-2 transition-colors"
          style={{ borderColor: "var(--c-border-strong)" }}
        >
          <Lock className="w-4 h-4" /> Changer mon mot de passe
        </button>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium hover:bg-surface-2 transition-colors"
            style={{ borderColor: "var(--c-border-strong)" }}
          >
            <LogOut className="w-4 h-4" /> Se déconnecter
          </button>
        </form>
      </div>

      {portalError && (
        <p className="text-xs text-red-600 mt-2">{portalError}</p>
      )}

      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </Section>
  );
}

function PlanBadge({ plan }: { plan: Plan }) {
  if (plan === "premium") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-white shadow-sm"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--c-premium-from), var(--c-premium-to))",
        }}
      >
        <Crown className="w-3.5 h-3.5" /> Premium
      </span>
    );
  }
  if (plan === "student") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider"
        style={{
          backgroundColor: "var(--c-primary-soft)",
          color: "var(--c-primary)",
        }}
      >
        <GraduationCap className="w-3.5 h-3.5" /> Étudiant
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider"
      style={{
        backgroundColor: "var(--c-surface-2)",
        color: "var(--c-text-muted)",
      }}
    >
      Gratuit
    </span>
  );
}

function PasswordModal({ onClose }: { onClose: () => void }) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (pw.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (pw !== confirm) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      setSuccess(true);
      setTimeout(onClose, 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.4)" }}
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border bg-surface p-6 shadow-2xl space-y-3"
        style={{ borderColor: "var(--c-border)" }}
      >
        <h3 className="text-lg font-bold text-app">Nouveau mot de passe</h3>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Nouveau mot de passe"
          className="w-full rounded-xl border bg-app px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
          style={{ borderColor: "var(--c-border)" }}
        />
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirmer"
          className="w-full rounded-xl border bg-app px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
          style={{ borderColor: "var(--c-border)" }}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        {success && (
          <p className="text-xs text-emerald-600 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Mot de passe mis à jour.
          </p>
        )}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border px-3 py-2 text-sm font-medium hover:bg-surface-2"
            style={{ borderColor: "var(--c-border-strong)" }}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 rounded-full bg-gradient-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? "Mise à jour…" : "Mettre à jour"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  B. Thème                                                        */
/* ---------------------------------------------------------------- */

function ThemeSection() {
  const { theme, setTheme } = useTheme();

  return (
    <Section
      icon={Palette}
      title="Thème"
      description="Choisis l'ambiance qui te ressemble. Le réglage est sauvegardé sur cet appareil."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTheme(t.id as ThemeId)}
              className="relative rounded-2xl border p-3 text-left transition-all hover:shadow-md"
              style={{
                borderColor: active ? "var(--c-primary)" : "var(--c-border)",
                borderWidth: active ? 2 : 1,
              }}
            >
              <div className="flex gap-1 mb-2">
                {t.preview.map((color, i) => (
                  <span
                    key={i}
                    className="block flex-1 h-10 rounded-md"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <p className="text-sm font-semibold text-app">{t.label}</p>
              {active && (
                <span
                  className="absolute top-2 right-2 inline-flex items-center justify-center w-5 h-5 rounded-full text-white"
                  style={{ backgroundColor: "var(--c-primary)" }}
                >
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- */
/*  C. Préférences                                                  */
/* ---------------------------------------------------------------- */

function PreferencesSection({
  plan,
  initialPreferredModel,
  opusUnlockedForTesting,
}: {
  plan: Plan;
  initialPreferredModel: PreferredModel;
  opusUnlockedForTesting: boolean;
}) {
  const [model, setModel] = useState<PreferredModel>(initialPreferredModel);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notif, setNotif] = useState(false);

  const canPickModel = plan === "premium" || opusUnlockedForTesting;

  // Sauvegarde côté serveur (Supabase). NULL côté DB = "auto".
  const onChangeModel = async (val: PreferredModel) => {
    setModel(val);
    setError(null);
    if (!canPickModel) return; // garde-fou UI (Premium, ou déverrouillage test)
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Tu n'es plus connecté.");
      const dbValue = val === "auto" ? null : val;
      const { error } = await supabase
        .from("profiles")
        .update({ preferred_model: dbValue })
        .eq("id", user.id);
      if (error) throw error;
      setSavedAt(Date.now());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Impossible d'enregistrer la préférence."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      icon={Sparkles}
      title="Préférences"
      description="Affine FicheIA à ton usage."
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-app">Modèle Claude</p>
          <p className="text-xs text-muted mt-0.5">
            {canPickModel
              ? opusUnlockedForTesting && plan !== "premium"
                ? "Mode test : Opus déverrouillé (UNLOCK_OPUS_FOR_TESTING). Choix sauvegardé sur ton compte."
                : "Tu peux forcer le modèle utilisé pour tes générations. La préférence est sauvegardée sur ton compte."
              : "Réservé aux abonnés Premium. Sinon, le modèle est choisi automatiquement selon ton plan."}
          </p>
          {canPickModel && (
            <p className="text-xs mt-1.5 h-4">
              {saving ? (
                <span className="inline-flex items-center gap-1 text-soft">
                  <Loader2 className="w-3 h-3 animate-spin" /> Enregistrement…
                </span>
              ) : error ? (
                <span className="text-red-600">{error}</span>
              ) : savedAt ? (
                <span
                  className="inline-flex items-center gap-1"
                  style={{ color: "var(--c-primary)" }}
                >
                  <Check className="w-3 h-3" /> Enregistré
                </span>
              ) : null}
            </p>
          )}
        </div>
        <select
          value={model}
          onChange={(e) => onChangeModel(e.target.value as PreferredModel)}
          disabled={!canPickModel || saving}
          className="rounded-xl border bg-app px-3 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2"
          style={{ borderColor: "var(--c-border)" }}
        >
          <option value="auto">Automatique (recommandé)</option>
          <option value="haiku">Claude Haiku (rapide)</option>
          <option value="sonnet">Claude Sonnet (équilibré)</option>
          <option value="opus">Claude Opus (max qualité)</option>
        </select>
      </div>

      <div className="flex items-center justify-between gap-3 pt-3 border-t" style={{ borderColor: "var(--c-border)" }}>
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-soft" />
          <div>
            <p className="text-sm font-medium text-app">Notifications email</p>
            <p className="text-xs text-muted mt-0.5">
              Recevoir un résumé hebdomadaire de ton activité.
              <span className="ml-1 italic text-soft">(bientôt)</span>
            </p>
          </div>
        </div>
        <Toggle checked={notif} onChange={setNotif} />
      </div>
    </Section>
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
      className="relative inline-flex items-center w-11 h-6 rounded-full transition-colors"
      style={{
        backgroundColor: checked ? "var(--c-primary)" : "var(--c-border-strong)",
      }}
      aria-pressed={checked}
    >
      <span
        className="inline-block w-5 h-5 rounded-full bg-white shadow transform transition-transform"
        style={{ transform: checked ? "translateX(22px)" : "translateX(2px)" }}
      />
    </button>
  );
}

/* ---------------------------------------------------------------- */
/*  Profil étude (filière, dates d'exam)                             */
/* ---------------------------------------------------------------- */

const FILIERES: { id: Filiere; label: string }[] = [
  { id: "college", label: "Collège" },
  { id: "lycee", label: "Lycée" },
  { id: "general", label: "Licence / général" },
  { id: "prepa", label: "Prépa / concours" },
  { id: "medecine", label: "Médecine / PASS" },
  { id: "droit", label: "Droit" },
  { id: "sciences", label: "Sciences" },
  { id: "lettres", label: "Lettres / SHS" },
  { id: "bts", label: "BTS / BUT" },
  { id: "staps", label: "STAPS" },
];

const SCHOOL_LEVELS: { id: SchoolLevel; label: string }[] = [
  { id: "6e", label: "6e" },
  { id: "5e", label: "5e" },
  { id: "4e", label: "4e" },
  { id: "3e", label: "3e" },
  { id: "2nde", label: "2nde" },
  { id: "1ere", label: "1re" },
  { id: "terminale", label: "Terminale" },
];

function StudyProfileSection() {
  const [filiere, setFiliere] = useState<Filiere>("general");
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel | "">("");
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [coeff, setCoeff] = useState("1");
  const [exams, setExams] = useState<
    { subject: string; date: string; coeff: number }[]
  >([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/profile/study")
      .then((r) => r.json())
      .then(
        (d: {
          filiere?: Filiere;
          school_level?: SchoolLevel;
          exam_dates?: typeof exams;
        }) => {
          if (d.filiere) setFiliere(d.filiere);
          if (d.school_level) setSchoolLevel(d.school_level);
          if (d.exam_dates) setExams(d.exam_dates);
        }
      )
      .catch(() => {});
  }, []);

  const save = async (
    nextExams = exams,
    nextFiliere = filiere,
    nextSchoolLevel = schoolLevel
  ) => {
    setSaving(true);
    await fetch("/api/profile/study", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filiere: nextFiliere,
        school_level: nextSchoolLevel || undefined,
        exam_dates: nextExams,
      }),
    });
    setSaving(false);
  };

  const addExam = () => {
    if (!subject.trim() || !date) return;
    const next = [
      ...exams,
      { subject: subject.trim(), date, coeff: Number(coeff) || 1 },
    ];
    setExams(next);
    setSubject("");
    setDate("");
    void save(next);
  };

  return (
    <Section
      icon={GraduationCap}
      title="Profil étudiant"
      description="Adapte les fiches à ton niveau (collège, lycée, supérieur) et tes examens."
    >
      <div>
        <label className="text-sm font-medium text-app">Filière</label>
        <select
          value={filiere}
          onChange={(e) => {
            const v = e.target.value as Filiere;
            setFiliere(v);
            void save(exams, v, schoolLevel);
          }}
          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
          style={{ borderColor: "var(--c-border)" }}
        >
          {FILIERES.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>
      {isSchoolFiliere(filiere) && (
        <div>
          <label className="text-sm font-medium text-app">Classe</label>
          <select
            value={schoolLevel}
            onChange={(e) => {
              const v = e.target.value as SchoolLevel | "";
              setSchoolLevel(v);
              void save(exams, filiere, v);
            }}
            className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
            style={{ borderColor: "var(--c-border)" }}
          >
            <option value="">— Choisir —</option>
            {SCHOOL_LEVELS.filter((l) =>
              filiere === "college"
                ? ["6e", "5e", "4e", "3e"].includes(l.id)
                : ["2nde", "1ere", "terminale"].includes(l.id)
            ).map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="pt-3 border-t space-y-3" style={{ borderColor: "var(--c-border)" }}>
        <p className="text-sm font-medium text-app flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Dates d&apos;examens (coefficients)
        </p>
        <ul className="space-y-1 text-sm text-muted">
          {exams.map((ex, i) => (
            <li key={i}>
              {ex.subject} — {new Date(ex.date).toLocaleDateString("fr-FR")} (×
              {ex.coeff})
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Matière"
            className="flex-1 min-w-[120px] rounded-lg border px-3 py-1.5 text-sm"
            style={{ borderColor: "var(--c-border)" }}
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-sm"
            style={{ borderColor: "var(--c-border)" }}
          />
          <input
            type="number"
            min={1}
            max={10}
            value={coeff}
            onChange={(e) => setCoeff(e.target.value)}
            className="w-16 rounded-lg border px-2 py-1.5 text-sm"
            style={{ borderColor: "var(--c-border)" }}
            title="Coefficient"
          />
          <button
            type="button"
            onClick={addExam}
            disabled={saving}
            className="rounded-full bg-gradient-primary px-3 py-1.5 text-xs font-semibold text-white"
          >
            Ajouter
          </button>
        </div>
      </div>
    </Section>
  );
}

function ReferralSection() {
  const [code, setCode] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [friendCode, setFriendCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/referral")
      .then((r) => r.json())
      .then((d: { code?: string; link?: string; referrals_count?: number }) => {
        setCode(d.code || null);
        setLink(d.link || null);
        setCount(d.referrals_count ?? 0);
      })
      .catch(() => {});
  }, []);

  const applyCode = async () => {
    const res = await fetch("/api/referral", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: friendCode }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setMsg(data.message || data.error || "");
  };

  return (
    <Section
      icon={Users}
      title="Parrainage"
      description="Invite un ami — vous gagnez tous les deux (offre à activer côté Stripe)."
    >
      {code && link && (
        <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "var(--c-border)" }}>
          <p className="font-semibold text-app">Ton code : {code}</p>
          <p className="text-muted mt-1 break-all">{link}</p>
          <p className="text-xs text-soft mt-2">{count} filleul(s) inscrit(s)</p>
        </div>
      )}
      <div className="flex gap-2 pt-2">
        <input
          value={friendCode}
          onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
          placeholder="Code d'un ami"
          className="flex-1 rounded-xl border px-3 py-2 text-sm"
          style={{ borderColor: "var(--c-border)" }}
        />
        <button
          type="button"
          onClick={applyCode}
          className="rounded-full border px-4 py-2 text-sm font-medium"
          style={{ borderColor: "var(--c-border-strong)" }}
        >
          Valider
        </button>
      </div>
      {msg && <p className="text-xs text-muted">{msg}</p>}
    </Section>
  );
}

/* ---------------------------------------------------------------- */
/*  D. Zone de danger                                                */
/* ---------------------------------------------------------------- */

function DangerSection({
  onDeleted,
  hasStripeCustomer,
  plan,
}: {
  onDeleted: () => void;
  hasStripeCustomer: boolean;
  plan: Plan;
}) {
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si l'user a un customer Stripe + un plan payant, on prévient qu'on
  // annulera son abonnement automatiquement. Sinon, message neutre.
  const willCancelStripe = hasStripeCustomer && plan !== "free";

  const handleDelete = async () => {
    if (confirmText !== "SUPPRIMER") {
      setError("Tape exactement SUPPRIMER pour confirmer.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || `Erreur ${res.status}`);
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue.");
      setLoading(false);
    }
  };

  return (
    <section
      className="rounded-2xl border bg-surface p-6 space-y-4"
      style={{ borderColor: "#fecaca" }}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <h2 className="text-lg font-bold text-red-700">Zone de danger</h2>
          <p className="text-sm text-muted mt-1">
            La suppression est irréversible. Tes fiches, flashcards et
            rédactions seront effacées.
            {willCancelStripe ? (
              <>
                {" "}
                <strong>Cette action annulera aussi ton abonnement
                Stripe s&apos;il y en a un</strong> — tu ne seras plus jamais
                facturé.
              </>
            ) : (
              " Si tu as un abonnement actif, il sera automatiquement annulé."
            )}
          </p>
        </div>
      </div>

      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          className="inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-50 text-red-700 px-4 py-2.5 text-sm font-semibold hover:bg-red-100 transition-colors"
        >
          <Trash2 className="w-4 h-4" /> Supprimer mon compte
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-900">
            Pour confirmer, tape <code className="font-bold">SUPPRIMER</code> en majuscules.
          </p>
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full rounded-xl border border-red-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
          />
          {error && <p className="text-xs text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={() => {
                setConfirming(false);
                setConfirmText("");
                setError(null);
              }}
              className="flex-1 rounded-full border border-red-300 bg-white text-red-700 px-3 py-2 text-sm font-medium hover:bg-red-100"
            >
              Annuler
            </button>
            <button
              onClick={handleDelete}
              disabled={loading || confirmText !== "SUPPRIMER"}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-red-600 text-white px-3 py-2 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              Supprimer définitivement
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- */
/*  Helpers UI                                                       */
/* ---------------------------------------------------------------- */

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border bg-surface p-6 space-y-5"
      style={{ borderColor: "var(--c-border)" }}
    >
      <div className="flex items-start gap-3">
        <span
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-primary-br text-white shadow-sm"
        >
          <Icon className="w-5 h-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-app">{title}</h2>
          <p className="text-sm text-muted mt-0.5">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
