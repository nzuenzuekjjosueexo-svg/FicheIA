"use client";

/**
 * Tooltip flottant affiché à droite d'un bouton de la sidebar compacte.
 */

type SidebarTooltipProps = {
  label: string;
};

export default function SidebarTooltip({ label }: SidebarTooltipProps) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-4 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 animate-fade-in"
    >
      {label}
    </span>
  );
}
