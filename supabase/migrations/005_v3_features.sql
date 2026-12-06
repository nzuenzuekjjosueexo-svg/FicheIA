-- ============================================================================
--  FicheIA — Migration 005 : fonctionnalités V3
--  Profil étude, dossiers UE, partage, quiz adaptatif, tuteur, parrainage
-- ============================================================================

-- Profil étudiant enrichi
alter table public.profiles
  add column if not exists filiere text default 'general',
  add column if not exists study_prefs jsonb default '{}'::jsonb,
  add column if not exists referral_code text,
  add column if not exists referred_by uuid references public.profiles(id) on delete set null;

create unique index if not exists profiles_referral_code_idx
  on public.profiles (referral_code)
  where referral_code is not null;

-- Dossiers UE / semestre
create table if not exists public.study_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  exam_date date,
  created_at timestamptz not null default now()
);

create index if not exists study_folders_user_idx on public.study_folders (user_id);

-- Lien génération ↔ dossier
create table if not exists public.folder_generations (
  folder_id uuid not null references public.study_folders(id) on delete cascade,
  generation_id uuid not null references public.generations(id) on delete cascade,
  primary key (folder_id, generation_id)
);

-- Tentatives quiz (heatmap lacunes)
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  generation_id uuid references public.generations(id) on delete cascade,
  score int not null,
  total int not null,
  weak_topics jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists quiz_attempts_user_gen_idx
  on public.quiz_attempts (user_id, generation_id, created_at desc);

-- Messages tuteur (professeur fantôme)
create table if not exists public.tutor_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  generation_id uuid not null references public.generations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists tutor_messages_gen_idx
  on public.tutor_messages (generation_id, created_at);

-- Partage privé (lien expirant)
create table if not exists public.share_links (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  generation_id uuid not null references public.generations(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists share_links_gen_idx on public.share_links (generation_id);

-- Parrainage
create table if not exists public.referral_claims (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (referred_id)
);

-- Colonnes optionnelles sur generations
alter table public.generations
  add column if not exists exam_type text default 'general',
  add column if not exists folder_id uuid references public.study_folders(id) on delete set null;

-- RLS
alter table public.study_folders enable row level security;
alter table public.folder_generations enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.tutor_messages enable row level security;
alter table public.share_links enable row level security;
alter table public.referral_claims enable row level security;

drop policy if exists "study_folders_own" on public.study_folders;
create policy "study_folders_own" on public.study_folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "folder_generations_own" on public.folder_generations;
create policy "folder_generations_own" on public.folder_generations
  for all using (
    exists (
      select 1 from public.study_folders f
      where f.id = folder_id and f.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.study_folders f
      where f.id = folder_id and f.user_id = auth.uid()
    )
  );

drop policy if exists "quiz_attempts_own" on public.quiz_attempts;
create policy "quiz_attempts_own" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tutor_messages_own" on public.tutor_messages;
create policy "tutor_messages_own" on public.tutor_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "share_links_own" on public.share_links;
create policy "share_links_own" on public.share_links
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "share_links_public_read" on public.share_links;
create policy "share_links_public_read" on public.share_links
  for select using (expires_at > now());

drop policy if exists "referral_claims_own" on public.referral_claims;
create policy "referral_claims_own" on public.referral_claims
  for select using (auth.uid() = referrer_id or auth.uid() = referred_id);

-- Lecture publique des générations via token valide (partage)
drop policy if exists "generations_share_read" on public.generations;
create policy "generations_share_read" on public.generations
  for select using (
    auth.uid() = user_id
    or public.is_admin()
    or exists (
      select 1 from public.share_links s
      where s.generation_id = id and s.expires_at > now()
    )
  );
