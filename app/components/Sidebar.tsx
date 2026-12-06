"use client";

/**
 * Sidebar — navigation latérale inspirée du layout CodePen (expand / collapse,
 * indicateur glissant, footer utilisateur extensible).
 *
 * Libellés : identiques à l'ancienne Navbar (Accueil, Rédaction, Génération…).
 * Configuration : `lib/sidebar-nav.ts`
 */

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronUp,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  PenLine,
  Settings,
  Wand2,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import Logo from "@/app/components/Logo";
import { usePlan } from "@/lib/usePlan";
import {
  SIDEBAR_ITEM_HEIGHT,
  SIDEBAR_NAV_GROUPS,
  SIDEBAR_SETTINGS,
  getVisibleNavItems,
  isSidebarActive,
  type SidebarNavItemConfig,
} from "@/lib/sidebar-nav";

type SidebarProps = {
  user: User | null;
  onPrimaryAction?: () => void;
};

function computeInitials(user: User): string {
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined);
  if (fullName?.trim()) {
    const parts = fullName.trim().split(/\s+/);
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  return (user.email?.split("@")[0]?.slice(0, 2) || "?").toUpperCase();
}

function NavButton({
  item,
  index,
  collapsed,
  active,
  onHover,
  onPrimaryAction,
}: {
  item: SidebarNavItemConfig;
  index: number;
  collapsed: boolean;
  active: boolean;
  onHover: (index: number | null) => void;
  onPrimaryAction?: () => void;
}) {
  const Icon = item.icon;
  const isGenerate = item.id === "generate";
  const className = `nav-button${active ? " nav-button--active" : ""}${isGenerate ? " nav-button--primary" : ""}`;

  const content = (
    <>
      <Icon className="nav-button-icon" strokeWidth={active ? 2.25 : 2} />
      <span className="nav-button-label">{item.label}</span>
    </>
  );

  const sharedProps = {
    className,
    "data-nav-index": index,
    onMouseEnter: () => onHover(index),
    onMouseLeave: () => onHover(null),
    "aria-current": active ? ("page" as const) : undefined,
  };

  if (isGenerate && onPrimaryAction) {
    return (
      <button type="button" onClick={onPrimaryAction} {...sharedProps}>
        {content}
      </button>
    );
  }

  return (
    <Link href={item.href} {...sharedProps}>
      {content}
    </Link>
  );
}

function SidebarFooter({
  user,
  collapsed,
  footerExpanded,
  onToggleFooter,
}: {
  user: User | null;
  collapsed: boolean;
  footerExpanded: boolean;
  onToggleFooter: () => void;
}) {
  const { isPremium, isStudent } = usePlan();

  if (!user) {
    return (
      <div className={`nav-footer${collapsed ? " nav-footer--collapsed" : ""}`}>
        <Link href="/login" className="nav-footer-heading nav-footer-guest">
          <span className="nav-footer-avatar nav-footer-avatar--guest">
            <LogIn className="h-4 w-4" />
          </span>
          {!collapsed && (
            <span className="nav-footer-titlebox">
              <span className="nav-footer-title">Connexion</span>
              <span className="nav-footer-subtitle">Créer un compte gratuit</span>
            </span>
          )}
        </Link>
      </div>
    );
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Mon compte";
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  const initials = computeInitials(user);
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase().trim();
  const isAdmin =
    !!adminEmail &&
    adminEmail === user.email?.toLowerCase().trim();

  const planLabel = isPremium
    ? "Premium"
    : isStudent
      ? "Étudiant"
      : isAdmin
        ? "Admin"
        : "Gratuit";

  return (
    <div
      className={`nav-footer${collapsed ? " nav-footer--collapsed" : ""}${footerExpanded ? " nav-footer--expanded" : ""}`}
    >
      <div className="nav-footer-heading">
        <span className="nav-footer-avatar">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              width={32}
              height={32}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
              unoptimized
            />
          ) : (
            <span className="nav-footer-avatar-fallback">{initials}</span>
          )}
        </span>
        {!collapsed && (
          <span className="nav-footer-titlebox">
            <span className="nav-footer-title">{displayName}</span>
            <span className="nav-footer-subtitle">{planLabel}</span>
          </span>
        )}
        <button
          type="button"
          className="nav-footer-toggle"
          onClick={onToggleFooter}
          aria-label={footerExpanded ? "Réduire le menu compte" : "Ouvrir le menu compte"}
          aria-expanded={footerExpanded}
        >
          <ChevronUp className={`h-4 w-4 transition-transform duration-200${footerExpanded ? " rotate-180" : ""}`} />
        </button>
      </div>

      {footerExpanded && !collapsed && (
        <div className="nav-footer-content">
          <FooterLink href="/generate" icon={Wand2} label="Générer une fiche" />
          <FooterLink href="/historique" icon={History} label="Mon historique" />
          <FooterLink href="/redaction" icon={PenLine} label="Mes rédactions" />
          <FooterLink href="/parametres" icon={Settings} label="Paramètres" />
          {isAdmin && (
            <FooterLink
              href="/admin"
              icon={LayoutDashboard}
              label="Dashboard admin"
              accent
            />
          )}
          <form action="/auth/signout" method="post" className="mt-2 border-t border-white/10 pt-2">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-red-400 transition-colors hover:bg-white/5"
            >
              <LogOut className="h-4 w-4" /> Se déconnecter
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function FooterLink({
  href,
  icon: Icon,
  label,
  accent = false,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-white/5${accent ? " text-violet-300" : " text-slate-300"}`}
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}

function SidebarPanel({ user, onPrimaryAction }: SidebarProps) {
  const pathname = usePathname() || "/";
  const [collapsed, setCollapsed] = useState(false);
  const [footerExpanded, setFooterExpanded] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const visibleItems = useMemo(() => getVisibleNavItems(user), [user]);
  const activeIndex = visibleItems.findIndex((item) =>
    isSidebarActive(pathname, item.href)
  );
  const highlightIndex = hoveredIndex ?? activeIndex;

  useEffect(() => {
    setFooterExpanded(false);
  }, [collapsed, pathname]);

  let runningIndex = 0;

  return (
    <aside
      id="nav-bar"
      className={collapsed ? "nav-bar nav-bar--collapsed" : "nav-bar"}
      aria-label="Navigation principale"
    >
      {/* Header */}
      <div id="nav-header" className="nav-header">
        <Link href="/" id="nav-title" className="nav-title">
          <Logo size={32} animated={false} />
          <span className="nav-title-text">FicheIA</span>
        </Link>
        <button
          type="button"
          className="nav-toggle-btn"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Déplier la navigation" : "Replier la navigation"}
          aria-expanded={!collapsed}
        >
          <span id="nav-toggle-burger" className="nav-toggle-burger" />
        </button>
        <hr className="nav-hr" />
      </div>

      {/* Navigation */}
      <div id="nav-content" className="nav-content">
        <div
          id="nav-content-highlight"
          className="nav-content-highlight"
          style={{
            top:
              highlightIndex >= 0
                ? `${highlightIndex * SIDEBAR_ITEM_HEIGHT + 16}px`
                : "-999px",
            opacity: highlightIndex >= 0 ? 1 : 0,
          }}
          aria-hidden="true"
        />

        {SIDEBAR_NAV_GROUPS.map((group, groupIndex) => (
          <div key={groupIndex}>
            {group.items
              .filter((item) => !item.requiresAuth || user)
              .map((item) => {
                const index = runningIndex++;
                return (
                  <NavButton
                    key={item.id}
                    item={item}
                    index={index}
                    collapsed={collapsed}
                    active={isSidebarActive(pathname, item.href)}
                    onHover={setHoveredIndex}
                    onPrimaryAction={
                      item.id === "generate" ? onPrimaryAction : undefined
                    }
                  />
                );
              })}
            {(groupIndex < SIDEBAR_NAV_GROUPS.length - 1 || user) && (
              <hr className="nav-hr nav-hr--inset" />
            )}
          </div>
        ))}

        {user && (
          <NavButton
            item={SIDEBAR_SETTINGS}
            index={runningIndex}
            collapsed={collapsed}
            active={isSidebarActive(pathname, SIDEBAR_SETTINGS.href)}
            onHover={setHoveredIndex}
          />
        )}
      </div>

      {/* Footer utilisateur */}
      <SidebarFooter
        user={user}
        collapsed={collapsed}
        footerExpanded={footerExpanded}
        onToggleFooter={() => setFooterExpanded((e) => !e)}
      />
    </aside>
  );
}

/** Barre mobile — onglets essentiels avec les anciens libellés. */
function SidebarMobileBar({ user }: SidebarProps) {
  const pathname = usePathname() || "/";
  const mobileItems = getVisibleNavItems(user).filter((item) =>
    ["home", "generate", "dossiers", "tarifs", "settings"].includes(item.id)
  );

  return (
    <nav className="nav-mobile" aria-label="Navigation mobile">
      {mobileItems.map((item) => {
        const Icon = item.icon;
        const active = isSidebarActive(pathname, item.href);
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`nav-mobile-item${active ? " nav-mobile-item--active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
      {!user && (
        <Link
          href="/login"
          className={`nav-mobile-item${isSidebarActive(pathname, "/login") ? " nav-mobile-item--active" : ""}`}
        >
          <LogIn className="h-5 w-5" />
          <span>Connexion</span>
        </Link>
      )}
    </nav>
  );
}

export default function Sidebar(props: SidebarProps) {
  return (
    <>
      <div className="nav-bar-wrapper hidden md:block">
        <SidebarPanel {...props} />
      </div>
      <SidebarMobileBar {...props} />
    </>
  );
}
