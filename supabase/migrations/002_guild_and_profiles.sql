-- ForPan — Migración 002: Perfil de Panadero y Gremio Panadero (Comunidad)
-- Incluye tablas profiles, guild_recipes, guild_recipe_votes, triggers de conteo, RLS y GRANTs.

-- ============================================================================
-- 1. EXTENSIÓN EN RECETAS PRIVADAS (trazabilidad de clonado)
-- ============================================================================

alter table public.recipes
  add column if not exists cloned_from_guild_id uuid;

-- ============================================================================
-- 2. PERFIL DE PANADERO / OBRADOR
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  bakery_name text,
  signature_mode text not null default 'display_name'
    check (signature_mode in ('display_name', 'bakery_name')),
  specialty text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- ============================================================================
-- 3. RECETAS COMPARTIDAS EN EL GREMIO PANADERO (SNAPSHOT TÉCNICO)
-- ============================================================================

create table if not exists public.guild_recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  source_recipe_id uuid references public.recipes(id) on delete set null,
  author_name text not null,
  author_note text,
  name text not null,
  description text,
  category text not null default 'General',
  default_unit_weight numeric(8,2) not null default 80,
  default_waste_pct numeric(5,2) not null default 2.0,
  notes text,
  ingredients jsonb not null,
  preferment jsonb,
  likes_count integer not null default 0,
  dislikes_count integer not null default 0,
  clones_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_guild_recipes_author_id on public.guild_recipes(author_id);
create index if not exists idx_guild_recipes_category on public.guild_recipes(category);
create index if not exists idx_guild_recipes_likes_count on public.guild_recipes(likes_count desc);
create index if not exists idx_guild_recipes_created_at on public.guild_recipes(created_at desc);

-- ============================================================================
-- 4. VOTOS DE RECETAS COMUNITARIAS (1 VOTO ÚNICO POR USUARIO Y RECETA)
-- ============================================================================

create table if not exists public.guild_recipe_votes (
  id uuid primary key default gen_random_uuid(),
  guild_recipe_id uuid not null references public.guild_recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote_type text not null check (vote_type in ('like', 'dislike')),
  created_at timestamptz not null default now(),
  unique (guild_recipe_id, user_id)
);

create index if not exists idx_guild_votes_recipe_id on public.guild_recipe_votes(guild_recipe_id);
create index if not exists idx_guild_votes_user_id on public.guild_recipe_votes(user_id);

-- Trigger para mantener likes_count y dislikes_count siempre sincronizados
create or replace function public.sync_guild_recipe_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.guild_recipe_id, old.guild_recipe_id);

  update public.guild_recipes
  set
    likes_count = (
      select count(*) from public.guild_recipe_votes
      where guild_recipe_id = target_id and vote_type = 'like'
    ),
    dislikes_count = (
      select count(*) from public.guild_recipe_votes
      where guild_recipe_id = target_id and vote_type = 'dislike'
    )
  where id = target_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sync_guild_votes on public.guild_recipe_votes;
create trigger trg_sync_guild_votes
  after insert or update or delete on public.guild_recipe_votes
  for each row
  execute function public.sync_guild_recipe_vote_counts();

-- Función segura para incrementar contador de clonados
create or replace function public.increment_guild_recipe_clones(target_guild_recipe_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.guild_recipes
  set clones_count = clones_count + 1
  where id = target_guild_recipe_id;
end;
$$;

-- ============================================================================
-- 5. PERMISOS (GRANT) Y ROW LEVEL SECURITY (RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.guild_recipes to authenticated;
grant select, insert, update, delete on table public.guild_recipe_votes to authenticated;
grant execute on function public.increment_guild_recipe_clones(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.guild_recipes enable row level security;
alter table public.guild_recipe_votes enable row level security;

-- Políticas para public.profiles
drop policy if exists "Authenticated users can view baker profiles" on public.profiles;
create policy "Authenticated users can view baker profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Políticas para public.guild_recipes
drop policy if exists "Authenticated users can view guild recipes" on public.guild_recipes;
create policy "Authenticated users can view guild recipes"
  on public.guild_recipes for select
  to authenticated
  using (true);

drop policy if exists "Users can publish their own guild recipes" on public.guild_recipes;
create policy "Users can publish their own guild recipes"
  on public.guild_recipes for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Authors can update their own guild recipes" on public.guild_recipes;
create policy "Authors can update their own guild recipes"
  on public.guild_recipes for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors can delete their own guild recipes" on public.guild_recipes;
create policy "Authors can delete their own guild recipes"
  on public.guild_recipes for delete
  to authenticated
  using (auth.uid() = author_id);

-- Políticas para public.guild_recipe_votes
drop policy if exists "Authenticated users can view votes" on public.guild_recipe_votes;
create policy "Authenticated users can view votes"
  on public.guild_recipe_votes for select
  to authenticated
  using (true);

drop policy if exists "Users can insert their own votes" on public.guild_recipe_votes;
create policy "Users can insert their own votes"
  on public.guild_recipe_votes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own votes" on public.guild_recipe_votes;
create policy "Users can update their own votes"
  on public.guild_recipe_votes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own votes" on public.guild_recipe_votes;
create policy "Users can delete their own votes"
  on public.guild_recipe_votes for delete
  to authenticated
  using (auth.uid() = user_id);

