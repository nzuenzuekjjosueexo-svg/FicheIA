"use client";

/**
 * Logo — emblème vectoriel de FicheIA.
 *
 * Concept : un cahier ouvert (deux pages en "V") + une étincelle à 4 branches
 * (l'IA qui jaillit du cahier). Le tout dans un carré arrondi rempli d'un
 * dégradé qui suit les variables CSS du thème (et devient doré pour Premium).
 *
 * Variantes :
 *   <Logo size={40} />                  → carré dégradé + glyphe blanc
 *   <Logo size={40} variant="plain" />  → glyphe seul, hérite de currentColor
 *
 * Anime subtilement à l'apparition (scale + rotation), et au survol
 * l'étincelle se met à pulser/tourner légèrement.
 */

import { motion, type Variants } from "framer-motion";
import type { CSSProperties } from "react";

type LogoProps = {
  /** Taille en px (le SVG est carré). */
  size?: number;
  /** "tile" (par défaut) = carré dégradé. "plain" = glyphe seul. */
  variant?: "tile" | "plain";
  /** Désactive les animations (utile en print, favicon, etc.). */
  animated?: boolean;
  className?: string;
  style?: CSSProperties;
};

export default function Logo({
  size = 36,
  variant = "tile",
  animated = true,
  className,
  style,
}: LogoProps) {
  const radius = size * 0.26;

  const containerStyle: CSSProperties = {
    width: size,
    height: size,
    borderRadius: radius,
    ...style,
  };

  if (variant === "plain") {
    return (
      <motion.span
        className={`inline-flex items-center justify-center ${className ?? ""}`}
        style={containerStyle}
        initial={animated ? { opacity: 0, scale: 0.7, rotate: -10 } : false}
        animate={animated ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        whileHover={animated ? "hover" : undefined}
      >
        <LogoGlyph size={size} animated={animated} />
      </motion.span>
    );
  }

  return (
    <motion.span
      className={`relative inline-flex items-center justify-center shadow-md bg-gradient-primary-br ${className ?? ""}`}
      style={containerStyle}
      initial={animated ? { opacity: 0, scale: 0.7, rotate: -10 } : false}
      animate={animated ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={animated ? "hover" : undefined}
    >
      <LogoGlyph size={size * 0.62} animated={animated} color="#ffffff" />
    </motion.span>
  );
}

/**
 * Glyphe seul (sans tuile dégradée). Utilise `color` (par défaut currentColor)
 * pour s'adapter au thème quand on l'utilise en variante "plain".
 */
function LogoGlyph({
  size,
  animated,
  color = "currentColor",
}: {
  size: number;
  animated: boolean;
  color?: string;
}) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      role="img"
    >
      {/* Cahier ouvert (deux pages inclinées formant un "V" doux) */}
      <motion.path
        d="M5 9 L15 11 L15 26 L5 24 Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        opacity={0.95}
      />
      <motion.path
        d="M27 9 L17 11 L17 26 L27 24 Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        opacity={0.95}
      />
      {/* Lignes "texte" sur les pages */}
      <line
        x1={7.5}
        y1={14}
        x2={13}
        y2={14.8}
        stroke={color}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.7}
      />
      <line
        x1={7.5}
        y1={17}
        x2={12}
        y2={17.6}
        stroke={color}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.55}
      />
      <line
        x1={19}
        y1={14.8}
        x2={24.5}
        y2={14}
        stroke={color}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.7}
      />
      <line
        x1={20}
        y1={17.6}
        x2={24.5}
        y2={17}
        stroke={color}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.55}
      />
      {/* Étincelle 4 branches (l'IA) en haut à droite */}
      <motion.g
        variants={animated ? sparkleVariants : undefined}
        initial={animated ? "rest" : false}
        animate={animated ? "rest" : undefined}
        style={{ transformOrigin: "23px 6px" }}
      >
        <path
          d="M23 1.5 L24 4.5 L27 5.5 L24 6.5 L23 9.5 L22 6.5 L19 5.5 L22 4.5 Z"
          fill={color}
        />
      </motion.g>
    </motion.svg>
  );
}

/** Variants framer-motion pour l'étincelle (état rest + hover du parent). */
const sparkleVariants: Variants = {
  rest: { scale: 1, rotate: 0 },
  hover: {
    scale: [1, 1.25, 1],
    rotate: [0, 25, 0],
    transition: { duration: 0.9, ease: [0.42, 0, 0.58, 1] },
  },
};
