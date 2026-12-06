"use client";

/**
 * SidebarUserSection — réglages + avatar utilisateur (section basse).
 */

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { LogIn, Settings } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import UserMenu from "@/app/components/UserMenu";
import SidebarNavItem from "./SidebarNavItem";
import SidebarTooltip from "./SidebarTooltip";
import { SIDEBAR_SETTINGS, isSidebarActive } from "@/lib/sidebar-nav";

const INTERACTION =
  "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]";

type SidebarUserSectionProps = {
  user: User | null;
  pathname: string;
  showSettings: boolean;
};

function GuestAvatar() {
  return (
    <Link
      href="/login"
      aria-label="Se connecter"
      className={`group relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/10 bg-white/5 hover:scale-105 hover:border-violet-400/60 hover:shadow-lg hover:shadow-violet-500/20 ${INTERACTION}`}
    >
      <LogIn className="h-5 w-5 text-slate-400 group-hover:text-white" />
      <SidebarTooltip label="Connexion" />
    </Link>
  );
}

function SidebarAvatarButton({
  user,
  onClick,
}: {
  user: User;
  onClick: () => void;
}) {
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined);
  const initials = fullName
    ? fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toUpperCase()
    : (user.email?.slice(0, 2) || "?").toUpperCase();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Menu compte"
      aria-haspopup="menu"
      className={`group relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/10 p-0.5 hover:scale-105 hover:border-transparent hover:bg-gradient-to-tr hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-indigo-500/30 ${INTERACTION}`}
    >
      <span className="relative h-full w-full overflow-hidden rounded-full bg-[#111827]">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt=""
            width={44}
            height={44}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
            unoptimized
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-semibold text-white">
            {initials}
          </span>
        )}
      </span>
      <SidebarTooltip label="Mon compte" />
    </button>
  );
}

function SettingsButtonGuest() {
  return (
    <Link
      href="/login"
      aria-label="Paramètres (connexion requise)"
      className={`group relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white ${INTERACTION}`}
    >
      <Settings className="h-5 w-5 transition-transform duration-[3s] ease-linear group-hover:rotate-[360deg]" />
      <SidebarTooltip label="Paramètres" />
    </Link>
  );
}

function SettingsButtonAuth({ pathname }: { pathname: string }) {
  const active = isSidebarActive(pathname, SIDEBAR_SETTINGS.href);
  return (
    <Link
      href={SIDEBAR_SETTINGS.href}
      aria-label={SIDEBAR_SETTINGS.label}
      aria-current={active ? "page" : undefined}
      className={`group relative flex h-11 w-11 items-center justify-center rounded-xl ${INTERACTION} ${
        active
          ? "bg-white/10 text-white"
          : "text-slate-400 hover:bg-white/5 hover:text-white"
      }`}
    >
      {active && (
        <span
          className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-violet-400 to-indigo-500"
          aria-hidden="true"
        />
      )}
      <Settings className="h-5 w-5 transition-transform duration-[3s] ease-linear group-hover:rotate-[360deg]" />
      <SidebarTooltip label={SIDEBAR_SETTINGS.label} />
    </Link>
  );
}

export default function SidebarUserSection({
  user,
  pathname,
  showSettings,
}: SidebarUserSectionProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="flex w-full flex-col items-center gap-5">
      {showSettings ? (
        <SettingsButtonAuth pathname={pathname} />
      ) : (
        <SettingsButtonGuest />
      )}

      {user ? (
        <div className="relative" ref={menuRef}>
          <SidebarAvatarButton
            user={user}
            onClick={() => setMenuOpen((o) => !o)}
          />
          <UserMenu
            user={user}
            showTrigger={false}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            placement="sidebar"
          />
        </div>
      ) : (
        <GuestAvatar />
      )}
    </div>
  );
}
