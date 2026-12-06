import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RedactionEditor from "./RedactionEditor";

export const dynamic = "force-dynamic";

/**
 * Page /redaction — éditeur de fiches manuelles.
 *
 * Côté serveur : si connecté, charge générations et fiches manuelles ;
 * sinon rend l'éditeur en mode invité (brouillon sessionStorage, pas de save API).
 */
export default async function RedactionPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-app">Page Rédaction</h1>
        <p className="mt-4 text-muted">
          Cette page nécessite Supabase. Configure tes clés dans
          <code className="mx-1 px-1 py-0.5 rounded bg-surface-2 text-sm">
            .env.local
          </code>
          puis relance le serveur.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <RedactionEditor
        generations={[]}
        manualFiches={[]}
        setupRequired={false}
        guestMode
      />
    );
  }

  // Liste des générations récentes (pour repartir d'une fiche existante)
  const { data: generations } = await supabase
    .from("generations")
    .select("id, title, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  // Liste des fiches manuelles déjà sauvegardées. Si la table n'existe pas
  // encore (migration 002 pas exécutée), on capture l'erreur silencieusement.
  let manualFiches: { id: string; title: string; updated_at: string }[] = [];
  let setupRequired = false;
  try {
    const { data, error } = await supabase
      .from("manual_fiches")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(20);
    if (error) {
      setupRequired = true;
    } else {
      manualFiches = data || [];
    }
  } catch {
    setupRequired = true;
  }

  return (
    <RedactionEditor
      generations={generations || []}
      manualFiches={manualFiches}
      setupRequired={setupRequired}
    />
  );
}
