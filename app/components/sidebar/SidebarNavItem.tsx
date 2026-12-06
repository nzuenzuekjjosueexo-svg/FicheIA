"use client";

/**
 * Bouton de navigation secondaire de la sidebar (icône + tooltip + état actif).
 */

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import SidebarTooltip from "./SidebarTooltip";

const INTERACTION =
  "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]";

type SidebarNavItemProps = {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  /** Remplace le lien par un bouton (ex. ouverture de modale). */
  onClick?: () => void;
};

export default function SidebarNavItem({
  href,
  label,
  icon: Icon,
  active = false,
  onClick,
}: SidebarNavItemProps) {
  const baseClass = `group relative flex h-11 w-11 items-center justify-center rounded-xl ${INTERACTION}`;

  const stateClass = active
    ? "bg-white/10 text-white"
    : "text-slate-400 hover:bg-white/5 hover:text-white active:scale-95";

  const content = (
    <>
      {active && (
        <span
          className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-violet-400 to-indigo-500"
          aria-hidden="true"
        />
      )}
      <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 2} />
      <SidebarTooltip label={label} />
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        className={`${baseClass} ${stateClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={`${baseClass} ${stateClass}`}
    >
      {content}
    </Link>
  );
}
