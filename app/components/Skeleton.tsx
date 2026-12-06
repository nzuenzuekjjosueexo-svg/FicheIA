/**
 * Skeleton — petit bloc gris animé "shimmer".
 *
 * Utilisé par tous les loading.tsx pour afficher un placeholder pendant
 * que le contenu réel charge. L'animation est définie dans globals.css
 * (`.skeleton`) et respecte automatiquement prefers-reduced-motion.
 */

import type { CSSProperties } from "react";

export default function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`skeleton rounded-lg ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}
