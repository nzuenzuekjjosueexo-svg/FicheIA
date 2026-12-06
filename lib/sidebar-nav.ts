import {
  FileText,
  FolderOpen,
  Home,
  PenLine,
  Settings,
  Tag,
  type LucideIcon,
} from "lucide-react";

/** Configuration d'un lien de navigation latérale. */
export type SidebarNavItemConfig = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  requiresAuth?: boolean;
};

export type SidebarNavGroup = {
  items: SidebarNavItemConfig[];
};

/** Groupes de navigation — libellés identiques à l'ancienne Navbar. */
export const SIDEBAR_NAV_GROUPS: SidebarNavGroup[] = [
  {
    items: [
      { id: "home", href: "/", label: "Accueil", icon: Home },
      { id: "redaction", href: "/redaction", label: "Rédaction", icon: PenLine },
      { id: "generate", href: "/generate", label: "Génération", icon: FileText },
    ],
  },
  {
    items: [
      { id: "dossiers", href: "/dossiers", label: "Dossiers UE", icon: FolderOpen },
      { id: "tarifs", href: "/tarifs", label: "Tarifs", icon: Tag },
    ],
  },
];

export const SIDEBAR_SETTINGS: SidebarNavItemConfig = {
  id: "settings",
  href: "/parametres",
  label: "Paramètres",
  icon: Settings,
  requiresAuth: true,
};

/** Hauteur d'une ligne de navigation (aligné sur le design CodePen). */
export const SIDEBAR_ITEM_HEIGHT = 54;

/** Routes sans barre latérale (plein écran). */
export const SIDEBAR_HIDDEN_PREFIXES = ["/login", "/auth/", "/partage/"];

export function isSidebarHiddenRoute(pathname: string): boolean {
  return SIDEBAR_HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

export function isSidebarActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Liste aplatie des onglets visibles (pour l'indicateur actif / survol). */
export function getVisibleNavItems(user: { id: string } | null): SidebarNavItemConfig[] {
  const items = SIDEBAR_NAV_GROUPS.flatMap((group) =>
    group.items.filter((item) => !item.requiresAuth || user)
  );
  if (user) items.push(SIDEBAR_SETTINGS);
  return items;
}
