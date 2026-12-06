import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminDashboard from "./AdminDashboard";
import type { AdminStats } from "./types";

// On évite tout cache : c'est un tableau de bord temps réel.
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Page d'administration — accessible uniquement à l'admin défini par
 * la variable d'environnement ADMIN_EMAIL. Toute autre personne est
 * redirigée silencieusement (aucun message, aucun lien dans l'app).
 */
export default async function AdminPage() {
  // 1. Supabase doit être configuré — sinon l'app n'a aucun moyen
  //    de savoir qui est connecté. On redirige vers l'accueil.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 2. Pas connecté → page de login
  if (!user) {
    redirect("/login?next=/admin");
  }

  // 3. Pas le bon email → on prétend que la page n'existe pas
  //    (redirection vers l'accueil, identique au comportement d'une URL inconnue
  //    pour ne pas trahir l'existence du dashboard).
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const userEmail = user.email?.toLowerCase().trim();
  if (!adminEmail || !userEmail || adminEmail !== userEmail) {
    redirect("/");
  }

  // 4. On charge les stats initiales côté serveur. Si la fonction RPC
  //    n'existe pas encore (migration SQL pas exécutée), on transmet
  //    un état "setup requis" au composant client.
  let initialStats: AdminStats | null = null;
  let setupError: string | null = null;
  try {
    const { data, error } = await supabase.rpc("admin_stats");
    if (error) {
      setupError = error.message;
    } else {
      initialStats = data as AdminStats;
    }
  } catch (e) {
    setupError = e instanceof Error ? e.message : "Erreur inconnue.";
  }

  return (
    <AdminDashboard
      initialStats={initialStats}
      setupError={setupError}
      adminEmail={userEmail}
    />
  );
}
