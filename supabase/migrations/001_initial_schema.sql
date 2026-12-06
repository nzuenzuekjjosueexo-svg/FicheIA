-- ============================================================================
--  FicheIA — Migration initiale (v1)
-- ----------------------------------------------------------------------------
--  Comment l'utiliser :
--    1. Ouvre ton projet sur https://supabase.com
--    2. Va dans "SQL Editor" (icône de base de données dans le menu de gauche)
--    3. Clique "New query"
--    4. Copie/colle TOUT ce fichier dans l'éditeur
--    5. Clique "Run" (en bas à droite, ou Ctrl+Enter)
--    6. À la fin, exécute la commande indiquée dans le bloc "ÉTAPE FINALE"
--       (en bas du fichier) pour définir ton email admin.
--
--  Ce script est idempotent : tu peux le ré-exécuter sans casser tes données.
-- ============================================================================


-- ----------------------------------------------------------------------------
--  Table : app_config
--  Petit stockage clé/valeur pour les paramètres globaux de l'app.
--  Sert notamment à stocker l'email de l'administrateur (= toi).
-- ----------------------------------------------------------------------------
create table if not exists public.app_config (
  key text primary key,
  value text
);

insert into public.app_config (key, value)
  values ('admin_email', 'nzuenzuekjjosueexo@gmail.com')
  on conflict (key) do nothing;

-- Aucun accès direct depuis le navigateur (RLS activée mais sans policy)
alter table public.app_config enable row level security;


-- ----------------------------------------------------------------------------
--  Table : profiles
--  Une ligne par utilisateur, liée à la table auth.users (gérée par Supabase).
--  C'est ici qu'on stocke le plan (gratuit/payant), l'id Stripe, etc.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free', 'student', 'premium')),
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);
create index if not exists profiles_plan_idx on public.profiles (plan);


-- ----------------------------------------------------------------------------
--  Table : generations
--  Une ligne par fiche IA générée. On stocke juste le titre et l'auteur.
-- ----------------------------------------------------------------------------
create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create index if not exists generations_user_id_idx on public.generations (user_id);
create index if not exists generations_created_at_idx on public.generations (created_at desc);


-- ----------------------------------------------------------------------------
--  Trigger : créer automatiquement un profil quand un user s'inscrit
--  Quand Supabase crée une ligne dans auth.users (après signup ou OAuth),
--  on insère une ligne miroir dans public.profiles avec son email.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ----------------------------------------------------------------------------
--  Helper : is_admin()
--  Renvoie true si l'email de l'utilisateur connecté correspond à la valeur
--  stockée dans la table app_config (clé 'admin_email').
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  admin_email text;
  user_email text;
begin
  select value into admin_email from public.app_config where key = 'admin_email';
  if admin_email is null or admin_email = '' then
    return false;
  end if;
  user_email := auth.jwt() ->> 'email';
  return user_email is not null and lower(user_email) = lower(admin_email);
end;
$$;


-- ----------------------------------------------------------------------------
--  Row Level Security (RLS)
--  Sans ces règles, n'importe qui pourrait lire toutes les données. ON ACTIVE.
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.generations enable row level security;

-- profiles : l'utilisateur voit/modifie son propre profil ; l'admin voit tout
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- generations : idem
drop policy if exists "generations_select_own_or_admin" on public.generations;
create policy "generations_select_own_or_admin"
  on public.generations for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "generations_insert_own" on public.generations;
create policy "generations_insert_own"
  on public.generations for insert
  with check (auth.uid() = user_id);

drop policy if exists "generations_delete_own_or_admin" on public.generations;
create policy "generations_delete_own_or_admin"
  on public.generations for delete
  using (auth.uid() = user_id or public.is_admin());


-- ----------------------------------------------------------------------------
--  Fonction admin_stats()
--  Retourne en une seule requête tous les KPI dont le dashboard a besoin.
--  Accessible UNIQUEMENT à l'admin (la fonction vérifie is_admin()).
--
--  Tarifs par défaut : Étudiant 4,99 € / Premium 9,99 €
--  Modifie les variables price_student / price_premium ci-dessous si besoin.
-- ----------------------------------------------------------------------------
create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result json;
  price_student numeric := 4.99;
  price_premium numeric := 9.99;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé : utilisateur non admin.';
  end if;

  select json_build_object(
    'total_users', (select count(*) from public.profiles),
    'users_this_month', (
      select count(*) from public.profiles
      where created_at >= date_trunc('month', now())
    ),
    'users_last_month', (
      select count(*) from public.profiles
      where created_at >= date_trunc('month', now()) - interval '1 month'
        and created_at <  date_trunc('month', now())
    ),
    'paying_users', (
      select count(*) from public.profiles where plan in ('student', 'premium')
    ),
    'mrr', (
      select coalesce(
        sum(case plan
              when 'student' then price_student
              when 'premium' then price_premium
              else 0
            end), 0)
      from public.profiles
      where plan in ('student', 'premium')
    ),
    'total_generations', (select count(*) from public.generations),
    'generations_this_month', (
      select count(*) from public.generations
      where created_at >= date_trunc('month', now())
    ),
    'signups_by_day', (
      select coalesce(json_agg(row_to_json(d) order by d.day), '[]'::json)
      from (
        select
          to_char(date_trunc('day', d.day), 'YYYY-MM-DD') as day,
          (select count(*) from public.profiles p
            where date_trunc('day', p.created_at) = d.day) as count
        from generate_series(
          date_trunc('day', now() - interval '29 days'),
          date_trunc('day', now()),
          interval '1 day'
        ) as d(day)
      ) d
    ),
    'recent_users', (
      select coalesce(json_agg(row_to_json(r)), '[]'::json)
      from (
        select
          p.id,
          p.email,
          p.plan,
          p.created_at,
          (select count(*) from public.generations g where g.user_id = p.id) as generations_count
        from public.profiles p
        order by p.created_at desc
        limit 20
      ) r
    )
  ) into result;

  return result;
end;
$$;


-- ----------------------------------------------------------------------------
--  Realtime : on active les notifications de changements sur les deux tables
--  pour pouvoir s'y abonner depuis le dashboard côté navigateur.
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.profiles;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.generations;
  exception when duplicate_object then null;
  end;
end $$;


-- ============================================================================
--  ÉTAPE FINALE — DÉJÀ CONFIGURÉE
-- ----------------------------------------------------------------------------
--  L'email admin a déjà été pré-rempli plus haut dans le INSERT de
--  app_config. Si un jour tu veux changer d'email admin, exécute :
--
--     update public.app_config
--        set value = 'nzuenzuekjjosueexo@gmail.com'
--      where key = 'admin_email';
--
--  N'oublie pas de mettre la MÊME valeur dans `.env.local` :
--     ADMIN_EMAIL=nzuenzuekjjosueexo@gmail.com
-- ============================================================================
