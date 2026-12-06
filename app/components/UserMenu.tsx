"use client";

/**
 * UserMenu — avatar + dropdown utilisateur, en haut à droite de la navbar.
 *
 * Affichage de l'avatar :
 *   - Si l'utilisateur a un avatar_url (Google OAuth), on l'affiche en image.
 *   - Sinon, cercle dégradé avec ses initiales (ex: "AL" pour alice@…).
 *   - Si plan Premium → mini badge doré (Crown) en bas à droite + halo pulsant.
 *   - Si plan Étudiant → fine bordure violette autour.
 *   - Si Admin → badge "Admin" violet.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Crown,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  PenLine,
  Settings,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { usePlan } from "@/lib/usePlan";

/** Calcule les initiales (2 lettres) à partir de l'email ou du full_name. */
function computeInitials(user: User): string {
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined);
  if (fullName && fullName.trim().length > 0) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (user.email) {
    const localPart = user.email.split("@")[0] || "";
    return (localPart.slice(0, 2) || "?").toUpperCase();
  }
  return "?";
}

type UserMenuProps = {
  user: User;
  /** Masque le bouton trigger (sidebar fournit son propre avatar). */
  showTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Position du panneau dropdown. */
  placement?: "navbar" | "sidebar";
};

export default function UserMenu({
  user,
  showTrigger = true,
  open: controlledOpen,
  onOpenChange,
  placement = "navbar",
}: UserMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpenState = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };
  const menuRef = useRef<HTMLDivElement>(null);
  const { isStudent, isPremium } = usePlan();

  useEffect(() => {
    if (!showTrigger) return;
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenState(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [showTrigger]);

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email ||
    "Mon compte";
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  const initials = computeInitials(user);

  // Détection "discrète" admin (côté client). La vraie protection est côté
  // serveur dans app/admin/page.tsx — voir aussi NEXT_PUBLIC_ADMIN_EMAIL.
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase().trim();
  const userEmail = user.email?.toLowerCase().trim();
  const isAdmin = !!adminEmail && !!userEmail && adminEmail === userEmail;

  const dropdownPositionClass =
    placement === "sidebar"
      ? "absolute bottom-0 left-full ml-4 w-64"
      : "absolute right-0 mt-2 w-64";

  return (
    <div className="relative" ref={menuRef}>
      {showTrigger && (
        <button
          onClick={() => setOpenState(!open)}
          className="flex items-center gap-2 rounded-full border bg-surface px-1 py-1 pr-2 sm:pr-3 hover:bg-surface-2 transition-colors"
          style={{ borderColor: "var(--c-border)" }}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          <Avatar
            avatarUrl={avatarUrl}
            initials={initials}
            isPremium={isPremium}
            isStudent={isStudent}
          />
          <span className="hidden sm:inline text-sm font-medium text-app max-w-[140px] truncate">
            {displayName}
          </span>
          {isPremium && (
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm"
              style={{
                backgroundImage:
                  "linear-gradient(to right, var(--c-premium-from), var(--c-premium-to))",
              }}
            >
              <Crown className="w-3 h-3" /> Premium
            </span>
          )}
          {!isPremium && isStudent && (
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
              style={{
                backgroundColor: "var(--c-primary-soft)",
                color: "var(--c-primary)",
              }}
            >
              <GraduationCap className="w-3 h-3" /> Étudiant
            </span>
          )}
          {isAdmin && (
            <span
              className="hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide border"
              style={{
                backgroundColor: "var(--c-primary-soft)",
                color: "var(--c-primary)",
                borderColor: "var(--c-border)",
              }}
            >
              Admin
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="menu"
          className={`${dropdownPositionClass} rounded-xl border bg-surface shadow-xl py-1 z-50 overflow-hidden`}
          style={{ borderColor: "var(--c-border)" }}
        >
          <div className="px-3 py-3 border-b" style={{ borderColor: "var(--c-border)" }}>
            <div className="flex items-center gap-3">
              <Avatar
                avatarUrl={avatarUrl}
                initials={initials}
                isPremium={isPremium}
                isStudent={isStudent}
                size={40}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-app truncate">
                  {displayName}
                </p>
                <p className="text-xs text-muted truncate">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {isPremium ? (
                <PlanPill
                  icon={Crown}
                  label="Premium"
                  gradient={true}
                />
              ) : isStudent ? (
                <PlanPill icon={GraduationCap} label="Étudiant" />
              ) : (
                <PlanPill icon={Sparkles} label="Gratuit" muted />
              )}
              {isAdmin && <PlanPill label="Admin" />}
            </div>
          </div>

          <MenuItem href="/generate" icon={Wand2} label="Générer une fiche" />
          <MenuItem href="/historique" icon={History} label="Mon historique" />
          <MenuItem href="/redaction" icon={PenLine} label="Mes rédactions" />
          <MenuItem href="/parametres" icon={Settings} label="Paramètres" />
          {isAdmin && (
            <MenuItem
              href="/admin"
              icon={LayoutDashboard}
              label="Dashboard admin"
              accent
            />
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-surface-2 text-left transition-colors"
              style={{ color: "#dc2626" }}
            >
              <LogOut className="w-4 h-4" /> Se déconnecter
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* -------------------- Sous-composants -------------------- */

function Avatar({
  avatarUrl,
  initials,
  isPremium,
  isStudent,
  size = 32,
}: {
  avatarUrl: string | undefined;
  initials: string;
  isPremium: boolean;
  isStudent: boolean;
  size?: number;
}) {
  // Anneau coloré pour les plans payants
  const ringStyle: React.CSSProperties = isPremium
    ? {
        padding: 2,
        backgroundImage:
          "linear-gradient(135deg, var(--c-premium-from), var(--c-premium-to))",
      }
    : isStudent
      ? {
          padding: 2,
          backgroundColor: "var(--c-primary)",
        }
      : { padding: 0 };

  return (
    <span
      className="relative inline-flex rounded-full"
      style={ringStyle}
    >
      {avatarUrl ? (
        <Image
          src={avatarUrl}
          alt=""
          width={size}
          height={size}
          className="rounded-full block"
          referrerPolicy="no-referrer"
          unoptimized
        />
      ) : (
        <span
          className="inline-flex items-center justify-center rounded-full text-white font-semibold bg-gradient-primary-br"
          style={{
            width: size,
            height: size,
            fontSize: Math.max(11, size / 2.8),
          }}
        >
          {initials}
        </span>
      )}
      {isPremium && (
        <span
          className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full text-white shadow-md animate-premium-pulse"
          style={{
            width: Math.max(14, size / 2.6),
            height: Math.max(14, size / 2.6),
            backgroundImage:
              "linear-gradient(135deg, var(--c-premium-from), var(--c-premium-to))",
          }}
          aria-hidden="true"
        >
          <Crown className="w-2.5 h-2.5" />
        </span>
      )}
    </span>
  );
}

function MenuItem({
  href,
  icon: Icon,
  label,
  accent = false,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  accent?: boolean;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-surface-2 transition-colors"
      style={{
        color: accent ? "var(--c-primary)" : "var(--c-text)",
      }}
    >
      <Icon className="w-4 h-4" /> {label}
    </a>
  );
}

function PlanPill({
  icon: Icon,
  label,
  gradient = false,
  muted = false,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  gradient?: boolean;
  muted?: boolean;
}) {
  if (gradient) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--c-premium-from), var(--c-premium-to))",
        }}
      >
        {Icon && <Icon className="w-3 h-3" />} {label}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
      style={{
        backgroundColor: muted ? "var(--c-surface-2)" : "var(--c-primary-soft)",
        color: muted ? "var(--c-text-muted)" : "var(--c-primary)",
      }}
    >
      {Icon && <Icon className="w-3 h-3" />} {label}
    </span>
  );
}
