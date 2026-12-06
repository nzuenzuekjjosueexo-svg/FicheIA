"use client";

/**
 * PageTransition — wrappe `children` dans un fade + slide vertical net.
 *
 * Utilisé dans app/layout.tsx pour donner une apparition franche à chaque
 * navigation. La clé `usePathname()` force le re-mount à chaque changement
 * de route, ce qui déclenche l'animation.
 *
 * Choix produit (mai 2026) :
 *   - 16px de slide + 400 ms : on veut que l'utilisateur SENTE la transition.
 *   - On respecte `prefers-reduced-motion` UNIQUEMENT pour réduire le slide,
 *     pas pour supprimer toute apparition (les pages doivent rester visibles).
 */

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  const distance = prefersReducedMotion ? 0 : 16;
  const duration = prefersReducedMotion ? 0.18 : 0.4;

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
