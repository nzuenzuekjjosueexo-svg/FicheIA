-- ============================================================================
--  FicheIA — Migration 004 : préférence de modèle Claude (Premium)
-- ----------------------------------------------------------------------------
--  Ajoute une colonne `preferred_model` à `profiles` permettant aux utilisateurs
--  Premium de forcer le modèle Claude utilisé lors des générations.
--
--  Valeurs autorisées :
--    NULL          → choix automatique selon le plan (par défaut)
--    'haiku'       → Claude Haiku  (rapide / économique)
--    'sonnet'      → Claude Sonnet (équilibré)
--    'opus'        → Claude Opus   (qualité maximale)
--
--  Comment l'utiliser :
--    1. Ouvre Supabase → SQL Editor
--    2. Copie/colle ce fichier
--    3. "Run"
--  Idempotent : peut être ré-exécuté sans casser tes données existantes.
-- ============================================================================

alter table public.profiles
  add column if not exists preferred_model text
  check (preferred_model in ('haiku', 'sonnet', 'opus'));
