"use client";

import Link from "next/link";
import { FolderOpen, LogIn } from "lucide-react";
import GuestSaveBanner from "@/app/components/GuestSaveBanner";

export default function GuestDossiers() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-3xl font-bold text-app flex items-center gap-2">
        <FolderOpen className="w-8 h-8" style={{ color: "var(--c-primary)" }} />
        Dossiers UE
      </h1>
      <div className="mt-6">
        <GuestSaveBanner next="/dossiers" />
      </div>
      <p className="text-muted mt-6">
        Les dossiers permettent de regrouper plusieurs cours et de lancer une
        synthèse UE. Cette fonctionnalité nécessite un compte pour enregistrer
        tes fiches.
      </p>
      <Link
        href="/login?next=/dossiers"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-white"
      >
        <LogIn className="w-4 h-4" /> Créer un compte gratuit
      </Link>
    </div>
  );
}
