-- ============================================================================
--  FicheIA — Migration 002 : fiches rédigées manuellement
-- ----------------------------------------------------------------------------
--  Crée la table `manual_fiches` utilisée par la page /redaction.
--  L'utilisateur peut écrire/éditer une fiche en Markdown, et joindre des
--  flashcards (paires question/réponse) directement.
--
--  Comment l'utiliser :
--    1. Ouvre Supabase → SQL Editor
--    2. Copie/colle ce fichier
--    3. "Run"
--  Idempotent : peut être ré-exécuté sans casser tes données existantes.
-- ============================================================================

create table if not exists public.manual_fiches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Nouvelle fiche',
  content_md text not null default '',
  flashcards jsonb not null default '[]'::jsonb,
  source_generation_id uuid references public.generations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists manual_fiches_user_id_idx on public.manual_fiches (user_id);
create index if not exists manual_fiches_updated_at_idx on public.manual_fiches (updated_at desc);

-- ----------------------------------------------------------------------------
--  RLS — un utilisateur ne voit/modifie que ses propres fiches (admin = tout)
-- ----------------------------------------------------------------------------
alter table public.manual_fiches enable row level security;

drop policy if exists "manual_fiches_select_own_or_admin" on public.manual_fiches;
create policy "manual_fiches_select_own_or_admin"
  on public.manual_fiches for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "manual_fiches_insert_own" on public.manual_fiches;
create policy "manual_fiches_insert_own"
  on public.manual_fiches for insert
  with check (auth.uid() = user_id);

drop policy if exists "manual_fiches_update_own" on public.manual_fiches;
create policy "manual_fiches_update_own"
  on public.manual_fiches for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "manual_fiches_delete_own_or_admin" on public.manual_fiches;
create policy "manual_fiches_delete_own_or_admin"
  on public.manual_fiches for delete
  using (auth.uid() = user_id or public.is_admin());

-- ----------------------------------------------------------------------------
--  Trigger updated_at — met à jour automatiquement la colonne à chaque UPDATE
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists manual_fiches_set_updated_at on public.manual_fiches;
create trigger manual_fiches_set_updated_at
  before update on public.manual_fiches
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
--  Realtime — pour synchroniser plusieurs onglets
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.manual_fiches;
  exception when duplicate_object then null;
  end;
end $$;
