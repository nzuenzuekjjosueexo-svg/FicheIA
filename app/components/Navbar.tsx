"use client";

/**
 * Navbar — barre de navigation principale.
 *
 * Présente sur toutes les pages (montée dans app/layout.tsx). Inclut :
 *   - Le logo FicheIA à gauche (composant <Logo/>) avec animation au hover.
 *   - Les onglets centraux avec icône à gauche du label (Accueil, Rédaction,
 *     Génération PDF, Tarifs, Paramètres). L'icône de l'onglet actif est
 *     légèrement plus grande et colorée ; au hover sur un onglet inactif
 *     l'icône fait un petit bounce.
 *   - Le UserMenu (ou bouton "Connexion") à droite.
 *   - Sur mobile : icône burger ouvre un menu plein écran avec stagger.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  Home,
  PenLine,
  FileText,
  FolderOpen,
  Tag,
  Settings,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import UserMenu from "./UserMenu";
import Logo from "./Logo";

type Tab = { href: string; label: string; icon: LucideIcon };

const TABS: Tab[] = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/redaction", label: "Rédaction", icon: PenLine },
  { href: "/generate", label: "Génération", icon: FileText },
  { href: "/dossiers", label: "Dossiers UE", icon: FolderOpen },
  { href: "/tarifs", label: "Tarifs", icon: Tag },
  { href: "/parametres", label: "Paramètres", icon: Settings },
];

function isActive(currentPath: string, tabHref: string): boolean {
  if (tabHref === "/") return currentPath === "/";
  return currentPath === tabHref || currentPath.startsWith(`${tabHref}/`);
}

/* Variants framer-motion pour l'icône d'onglet :
   - inactif au repos : taille normale
   - inactif au hover (parent) : petit bounce vertical + scale
   - actif : un peu plus grand */
const iconVariants: Variants = {
  rest: { y: 0, scale: 1, rotate: 0 },
  hover: {
    y: [0, -3, 0],
    rotate: [0, -8, 0],
    transition: { duration: 0.45, ease: [0.42, 0, 0.58, 1] },
  },
  active: { scale: 1.12, y: 0, rotate: 0 },
};

export default function Navbar({ user }: { user: User | null }) {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const tabs = user
    ? TABS
    : TABS.filter((tab) => tab.href !== "/parametres");

  // Fermeture automatique du menu mobile quand on change de page
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Empêche le scroll du body quand le menu plein écran est ouvert
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md border-b"
      style={{
        backgroundColor: "color-mix(in srgb, var(--c-bg) 75%, transparent)",
        borderColor: "var(--c-border)",
      }}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        {/* ----- Logo ----- */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-xl flex-shrink-0 text-app group"
        >
          <Logo size={36} />
          <span>FicheIA</span>
        </Link>

        {/* ----- Onglets desktop ----- */}
        <ul className="hidden lg:flex items-center gap-1 mx-auto">
          {tabs.map((tab) => {
            const active = isActive(pathname, tab.href);
            const Icon = tab.icon;
            return (
              <li key={tab.href} className="relative">
                <motion.div
                  initial="rest"
                  animate={active ? "active" : "rest"}
                  whileHover={!active ? "hover" : "active"}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    href={tab.href}
                    className="relative inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors"
                    style={{
                      color: active ? "var(--c-primary)" : "var(--c-text-muted)",
                    }}
                  >
                    <motion.span variants={iconVariants} className="inline-flex">
                      <Icon
                        className="w-4 h-4"
                        style={{
                          color: active
                            ? "var(--c-primary)"
                            : "var(--c-text-muted)",
                        }}
                      />
                    </motion.span>
                    <span>{tab.label}</span>
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        className="absolute left-3 right-3 -bottom-[10px] h-0.5 rounded-full"
                        style={{ backgroundColor: "var(--c-primary)" }}
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </Link>
                </motion.div>
              </li>
            );
          })}
        </ul>

        {/* ----- Droite : user menu ou bouton connexion ----- */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {user ? (
            <UserMenu user={user} />
          ) : (
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/login"
                className="rounded-full bg-gradient-primary px-4 py-2 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-shadow"
              >
                Connexion
              </Link>
            </motion.div>
          )}

          {/* Burger mobile */}
          <motion.button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            whileTap={{ scale: 0.92 }}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-app hover:bg-surface-2 transition-colors"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileOpen}
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen ? (
                <motion.span
                  key="x"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <X className="w-5 h-5 text-app" />
                </motion.span>
              ) : (
                <motion.span
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <Menu className="w-5 h-5 text-app" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </nav>

      {/* ----- Menu mobile plein écran ----- */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="lg:hidden border-t"
            style={{
              borderColor: "var(--c-border)",
              backgroundColor: "var(--c-bg)",
            }}
          >
            <motion.ul
              className="px-4 py-4 space-y-1"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.06 } },
              }}
            >
              {tabs.map((tab) => {
                const active = isActive(pathname, tab.href);
                const Icon = tab.icon;
                return (
                  <motion.li
                    key={tab.href}
                    variants={{
                      hidden: { opacity: 0, x: -16 },
                      visible: { opacity: 1, x: 0 },
                    }}
                  >
                    <Link
                      href={tab.href}
                      className="flex items-center justify-between px-3 py-3 rounded-xl text-base font-medium transition-colors"
                      style={{
                        backgroundColor: active
                          ? "var(--c-primary-soft)"
                          : "transparent",
                        color: active ? "var(--c-primary)" : "var(--c-text)",
                      }}
                    >
                      <span className="inline-flex items-center gap-3">
                        <Icon
                          className="w-5 h-5"
                          style={{
                            color: active
                              ? "var(--c-primary)"
                              : "var(--c-text-muted)",
                          }}
                        />
                        {tab.label}
                      </span>
                      {active && (
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: "var(--c-primary)" }}
                        />
                      )}
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
