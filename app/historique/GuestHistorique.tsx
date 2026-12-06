"use client";

import Link from "next/link";
import { History, LogIn } from "lucide-react";
import GuestSaveBanner from "@/app/components/GuestSaveBanner";

export default function GuestHistorique() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold text-app flex items-center gap-2">
        <History className="w-8 h-8" style={{ color: "var(--c-primary)" }} />
        Historique
      </h1>
      <div className="mt-6">
        <GuestSaveBanner next="/historique" />
      </div>
      <p className="text-muted mt-6">
        L&apos;historique liste les fiches sauvegardées sur ton compte. En mode
        invité, tu peux générer sur{" "}
        <Link href="/generate" className="underline" style={{ color: "var(--c-primary)" }}>
          la page Génération
        </Link>
        , mais elles ne seront pas conservées ici.
      </p>
      <Link
        href="/login?next=/historique"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-white"
      >
        <LogIn className="w-4 h-4" /> Créer un compte gratuit
      </Link>
    </div>
  );
}
