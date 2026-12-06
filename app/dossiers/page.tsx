import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DossiersClient from "./DossiersClient";
import GuestDossiers from "./GuestDossiers";

export const dynamic = "force-dynamic";

export default async function DossiersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return <GuestDossiers />;

  let folders: { id: string; name: string; description: string | null; exam_date: string | null; created_at: string }[] = [];
  try {
    const { data } = await supabase
      .from("study_folders")
      .select("id, name, description, exam_date, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    folders = data || [];
  } catch {
    /* migration 005 pas encore passée */
  }

  return <DossiersClient initialFolders={folders} />;
}
