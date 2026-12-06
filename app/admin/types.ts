/**
 * Forme du JSON retourné par la fonction Postgres `admin_stats()`.
 * Voir supabase/migrations/001_initial_schema.sql pour la définition.
 */
export type AdminStats = {
  total_users: number;
  users_this_month: number;
  users_last_month: number;
  paying_users: number;
  mrr: number;
  total_generations: number;
  generations_this_month: number;
  signups_by_day: { day: string; count: number }[];
  recent_users: {
    id: string;
    email: string;
    plan: "free" | "student" | "premium";
    created_at: string;
    generations_count: number;
  }[];
};
