"use client";

/**
 * AppShell — layout flex global : sidebar fixe à gauche + zone de contenu scrollable.
 */

import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import Sidebar from "@/app/components/Sidebar";
import PageTransition from "@/app/components/PageTransition";
import Logo from "@/app/components/Logo";
import { isSidebarHiddenRoute } from "@/lib/sidebar-nav";
import type { ReactNode } from "react";

type AppShellProps = {
  user: User | null;
  children: ReactNode;
};

export default function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname() || "/";
  const hideSidebar = isSidebarHiddenRoute(pathname);

  if (hideSidebar) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-app">
        <main className="flex-1">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#0B0F19]">
      <Sidebar user={user} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:pl-0">
        <main className="min-h-screen flex-1 overflow-y-auto bg-app pb-20 md:pb-0">
          <PageTransition>{children}</PageTransition>
        </main>

        <footer
          className="hidden shrink-0 border-t py-6 text-sm text-muted md:block"
          style={{ borderColor: "var(--c-border)" }}
        >
          <div className="flex flex-col items-center justify-center gap-2.5 px-4 text-center sm:flex-row">
            <div className="flex items-center gap-2.5">
              <Logo size={22} animated={false} />
              <span>© 2026 FicheIA — Fait avec passion pour les étudiants</span>
            </div>
            <span className="hidden text-soft sm:inline" aria-hidden="true">
              ·
            </span>
            <a href="/legal/cookies" className="text-soft hover:underline">
              Cookies
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
