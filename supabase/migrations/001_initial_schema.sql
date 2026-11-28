-- ForPan — Esquema Inicial de Base de Datos (Supabase / PostgreSQL)
-- Incluye tablas, índices, triggers, políticas RLS y seed automático de 4 recetas base.

-- ============================================================================
-- 1. TABLAS
-- ============================================================================

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  category text default 'General',
  default_unit_weight numeric(8,2) not null default 80,
  default_waste_pct numeric(5,2) not null default 2.0,
  notes text,
  is_starter_template boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  name text not null,
  category text not null check (category in ('flour', 'liquid', 'yeast', 'salt', 'fat', 'sugar', 'other')),
  percentage numeric(7,3) not null check (percentage > 0),
  sort_order integer not null default 0
);

create table if not exists public.recipe_preferments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null unique references public.recipes(id) on delete cascade,
  name text not null,
  type text not null check (type in ('poolish', 'sponge', 'sourdough')),
  flour_percentage numeric(5,2) not null check (flour_percentage > 0 and flour_percentage < 100),
  hydration_percentage numeric(5,2) not null check (hydration_percentage > 0),
  yeast_percentage numeric(5,3) not null default 0.2,
  target_flour_name text,
  fermentation_notes text
);

-- Índices para consultas rápidas
create index if not exists idx_recipes_user_id on public.recipes(user_id);
create index if not exists idx_recipe_ingredients_recipe_id on public.recipe_ingredients(recipe_id);
create index if not exists idx_recipe_preferments_recipe_id on public.recipe_preferments(recipe_id);

-- Trigger para actualizar updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_recipes_updated_at on public.recipes;
create trigger set_recipes_updated_at
  before update on public.recipes
  for each row
  execute function public.handle_updated_at();

-- ============================================================================
-- 2. SEGURIDAD: PERMISOS Y ROW LEVEL SECURITY (RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.recipes to authenticated;
grant select, insert, update, delete on table public.recipe_ingredients to authenticated;
grant select, insert, update, delete on table public.recipe_preferments to authenticated;

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_preferments enable row level security;

-- Políticas para public.recipes
drop policy if exists "Users can view their own recipes" on public.recipes;
create policy "Users can view their own recipes"
  on public.recipes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own recipes" on public.recipes;
create policy "Users can insert their own recipes"
  on public.recipes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own recipes" on public.recipes;
create policy "Users can update their own recipes"
  on public.recipes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own recipes" on public.recipes;
create policy "Users can delete their own recipes"
  on public.recipes for delete
  using (auth.uid() = user_id);

-- Políticas para public.recipe_ingredients
drop policy if exists "Users can view ingredients of their recipes" on public.recipe_ingredients;
create policy "Users can view ingredients of their recipes"
  on public.recipe_ingredients for select
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert ingredients to their recipes" on public.recipe_ingredients;
create policy "Users can insert ingredients to their recipes"
  on public.recipe_ingredients for insert
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update ingredients of their recipes" on public.recipe_ingredients;
create policy "Users can update ingredients of their recipes"
  on public.recipe_ingredients for update
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete ingredients of their recipes" on public.recipe_ingredients;
create policy "Users can delete ingredients of their recipes"
  on public.recipe_ingredients for delete
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- Políticas para public.recipe_preferments
drop policy if exists "Users can view preferments of their recipes" on public.recipe_preferments;
create policy "Users can view preferments of their recipes"
  on public.recipe_preferments for select
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_preferments.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert preferments to their recipes" on public.recipe_preferments;
create policy "Users can insert preferments to their recipes"
  on public.recipe_preferments for insert
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_preferments.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update preferments of their recipes" on public.recipe_preferments;
create policy "Users can update preferments of their recipes"
  on public.recipe_preferments for update
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_preferments.recipe_id
        and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_preferments.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete preferments of their recipes" on public.recipe_preferments;
create policy "Users can delete preferments of their recipes"
  on public.recipe_preferments for delete
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_preferments.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 3. SEED AUTOMÁTICO DE 4 RECETAS BASE (ONBOARDING)
-- ============================================================================

create or replace function public.seed_starter_recipes_for_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r1_id uuid;
  r2_id uuid;
  r3_id uuid;
  r4_id uuid;
begin
  -- Idempotencia: no insertar si el usuario ya tiene recetas
  if exists (select 1 from public.recipes where user_id = target_user_id) then
    return;
  end if;

  -- 1. Pan Dulce Suave (50 g/u)
  insert into public.recipes (user_id, name, description, category, default_unit_weight, default_waste_pct, notes, is_starter_template)
  values (
    target_user_id,
    'Pan Dulce Suave',
    'Masa enriquecida tierna y aromática, ideal para bollitos, piñitas o pan dulce tradicional.',
    'Dulce',
    50,
    2.0,
    'Hornear a 175°C por 15–18 min. Pintar con huevo batido antes de hornear.',
    true
  ) returning id into r1_id;

  insert into public.recipe_ingredients (recipe_id, name, category, percentage, sort_order) values
    (r1_id, 'Harina panadera', 'flour', 100.0, 0),
    (r1_id, 'Agua / Leche', 'liquid', 45.0, 1),
    (r1_id, 'Azúcar', 'sugar', 20.0, 2),
    (r1_id, 'Mantequilla / Margarina', 'fat', 12.0, 3),
    (r1_id, 'Huevo', 'other', 10.0, 4),
    (r1_id, 'Levadura seca instantánea', 'yeast', 1.5, 5),
    (r1_id, 'Sal', 'salt', 1.5, 6);

  -- 2. Pan de Hamburguesa (con Esponja) (90 g/u)
  insert into public.recipes (user_id, name, description, category, default_unit_weight, default_waste_pct, notes, is_starter_template)
  values (
    target_user_id,
    'Pan de Hamburguesa (con Esponja)',
    'Bollo esponjoso con miga suave y buena estructura gracias al prefermento de esponja.',
    'Salado',
    90,
    2.0,
    'Fermentar en bloque 45 min, bolear a 90g, fermentar 60 min y hornear a 190°C por 14–16 min.',
    true
  ) returning id into r2_id;

  insert into public.recipe_ingredients (recipe_id, name, category, percentage, sort_order) values
    (r2_id, 'Harina panadera', 'flour', 100.0, 0),
    (r2_id, 'Agua', 'liquid', 52.0, 1),
    (r2_id, 'Azúcar', 'sugar', 10.0, 2),
    (r2_id, 'Mantequilla', 'fat', 8.0, 3),
    (r2_id, 'Huevo', 'other', 8.0, 4),
    (r2_id, 'Leche en polvo', 'other', 4.0, 5),
    (r2_id, 'Levadura seca instantánea', 'yeast', 1.5, 6),
    (r2_id, 'Sal', 'salt', 1.8, 7);

  insert into public.recipe_preferments (recipe_id, name, type, flour_percentage, hydration_percentage, yeast_percentage, target_flour_name, fermentation_notes)
  values (
    r2_id,
    'Esponja',
    'sponge',
    25.0,
    60.0,
    0.5,
    'Harina panadera',
    'Fermentar 1–2 horas a temperatura ambiente hasta duplicar volumen antes del amasado final.'
  );

  -- 3. Pan Francés / Canilla (con Poolish) (250 g/u)
  insert into public.recipes (user_id, name, description, category, default_unit_weight, default_waste_pct, notes, is_starter_template)
  values (
    target_user_id,
    'Pan Francés / Canilla (con Poolish)',
    'Corteza crujiente y miga abierta con sabor complejo desarrollado por el poolish.',
    'Artesanal',
    250,
    2.0,
    'Hornear a 230°C con vapor inicial los primeros 10 min; completar 22–25 min hasta dorar.',
    true
  ) returning id into r3_id;

  insert into public.recipe_ingredients (recipe_id, name, category, percentage, sort_order) values
    (r3_id, 'Harina panadera', 'flour', 100.0, 0),
    (r3_id, 'Agua', 'liquid', 62.0, 1),
    (r3_id, 'Sal', 'salt', 2.0, 2),
    (r3_id, 'Levadura seca instantánea', 'yeast', 0.8, 3),
    (r3_id, 'Azúcar (opcional para color)', 'sugar', 1.0, 4);

  insert into public.recipe_preferments (recipe_id, name, type, flour_percentage, hydration_percentage, yeast_percentage, target_flour_name, fermentation_notes)
  values (
    r3_id,
    'Poolish 12h',
    'poolish',
    20.0,
    100.0,
    0.2,
    'Harina panadera',
    'Fermentar 8–12 horas en frío o 3 horas a temperatura ambiente hasta burbujear en la superficie.'
  );

  -- 4. Pan de Molde Integral (Múltiples Harinas) (600 g/molde)
  insert into public.recipes (user_id, name, description, category, default_unit_weight, default_waste_pct, notes, is_starter_template)
  values (
    target_user_id,
    'Pan de Molde Integral (Múltiples Harinas)',
    'Pan de caja equilibrado con 30% de harina integral, ideal para sándwiches y tostadas.',
    'Molde',
    600,
    2.0,
    'Dejar reposar autólisis 20 min. Hornear en molde engrasado a 190°C por 35–40 min.',
    true
  ) returning id into r4_id;

  insert into public.recipe_ingredients (recipe_id, name, category, percentage, sort_order) values
    (r4_id, 'Harina panadera blanca', 'flour', 70.0, 0),
    (r4_id, 'Harina integral de trigo', 'flour', 30.0, 1),
    (r4_id, 'Agua', 'liquid', 68.0, 2),
    (r4_id, 'Miel o azúcar morena', 'sugar', 6.0, 3),
    (r4_id, 'Aceite vegetal o mantequilla', 'fat', 5.0, 4),
    (r4_id, 'Sal', 'salt', 2.0, 5),
    (r4_id, 'Levadura seca instantánea', 'yeast', 1.2, 6);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_starter_recipes_for_user(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

