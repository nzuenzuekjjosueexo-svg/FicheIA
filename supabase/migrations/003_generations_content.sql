-- ============================================================================
--  FicheIA — Migration 003 : contenu complet des générations
-- ----------------------------------------------------------------------------
--  Ajoute deux colonnes à la table `generations` :
--    - content      : JSONB qui stocke la fiche + flashcards + quiz générés
--                     (permet de rouvrir une fiche depuis /historique)
--    - model_used   : texte (Claude Haiku / Sonnet / Opus utilisé)
--
--  Comment l'utiliser :
--    1. Ouvre Supabase → SQL Editor
--    2. Copie/colle ce fichier
--    3. "Run"
--  Idempotent : peut être ré-exécuté sans casser tes données existantes.
-- ============================================================================

alter table public.generations
  add column if not exists content jsonb,
  add column if not exists model_used text;

create index if not exists generations_user_created_idx
  on public.generations (user_id, created_at desc);
