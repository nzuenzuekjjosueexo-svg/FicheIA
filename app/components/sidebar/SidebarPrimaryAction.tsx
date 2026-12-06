"use client";

/**
 * CTA principal « Générer une fiche » — bouton néon avec micro-interactions.
 * Mapper `onClick` pour ouvrir une modale d'upload à la place de la navigation.
 */

import Link from "next/link";
import { Sparkles } from "lucide-react";
import SidebarTooltip from "./SidebarTooltip";

const INTERACTION =
  "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]";

type SidebarPrimaryActionProps = {
  href: string;
  label: string;
  active?: boolean;
  onClick?: () => void;
};

export default function SidebarPrimaryAction({
  href,
  label,
  active = false,
  onClick,
}: SidebarPrimaryActionProps) {
  const baseClass = `group relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 bg-[length:200%_200%] bg-left shadow-lg shadow-indigo-500/20 hover:scale-110 hover:bg-right hover:shadow-indigo-500/40 active:scale-105 ${INTERACTION}`;

  const content = (
    <>
      {active && (
        <span
          className="absolute -left-3 top-1/2 h-7 w-1 -translate-y-1/2 rounded-full bg-white"
          aria-hidden="true"
        />
      )}
      <Sparkles className="h-6 w-6 text-white" strokeWidth={2.25} />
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
        className={baseClass}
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
      className={baseClass}
    >
      {content}
    </Link>
  );
}
