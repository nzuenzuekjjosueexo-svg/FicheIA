"use client";

/**
 * ThemeProvider — gère les thèmes visuels de l'app.
 *
 * Fonctionnement :
 *  - Au montage, on lit le thème enregistré dans localStorage (ou "clair" par défaut).
 *  - On pose l'attribut data-theme="..." sur <html>, ce qui active les CSS
 *    variables définies dans app/globals.css (voir [data-theme="..."]).
 *  - On expose un hook useTheme() qui permet aux composants (page Paramètres
 *    notamment) de lire et changer le thème.
 *  - Un script inline injecté dans <head> applique le thème AVANT le rendu
 *    React pour éviter le "flash of unstyled content".
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const THEMES = [
  { id: "clair", label: "Clair", preview: ["#ffffff", "#7c3aed", "#3b82f6"] },
  { id: "sombre", label: "Sombre", preview: ["#0b1020", "#a78bfa", "#60a5fa"] },
  { id: "violet", label: "Violet", preview: ["#faf5ff", "#6d28d9", "#c026d3"] },
  { id: "oceanic", label: "Océanique", preview: ["#f0f9ff", "#0284c7", "#06b6d4"] },
  { id: "forest", label: "Forêt", preview: ["#f0fdf4", "#16a34a", "#0d9488"] },
  { id: "sunset", label: "Coucher de soleil", preview: ["#fff7ed", "#ea580c", "#db2777"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

const STORAGE_KEY = "ficheia:theme";
const DEFAULT_THEME: ThemeId = "clair";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Script qui s'exécute AVANT le rendu React pour éviter le flash blanc
 * quand l'utilisateur est en mode sombre. Injecté tel quel dans <head>.
 */
export const themeScript = `
(function() {
  try {
    var t = localStorage.getItem('${STORAGE_KEY}') || '${DEFAULT_THEME}';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', '${DEFAULT_THEME}');
  }
})();
`;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    // Lecture initiale (côté navigateur uniquement)
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
      if (stored && THEMES.some((t) => t.id === stored)) {
        setThemeState(stored);
        document.documentElement.setAttribute("data-theme", stored);
      }
    } catch {
      // localStorage indisponible (mode privé Safari, etc.) → on garde le défaut
    }
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // pas grave, le thème reste appliqué pour cette session
    }
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    // Fallback : si le provider n'est pas monté (cas rare), on retourne un
    // setter no-op pour ne pas crasher l'app.
    return { theme: DEFAULT_THEME, setTheme: () => {} };
  }
  return ctx;
}
