-- WeRateTea: initial schema
-- Run this in the Supabase SQL editor (Dashboard → SQL → New query) on a fresh project.

-- Extensions
create extension if not exists "pgcrypto";

-- =========================================================================
-- Tables
-- =========================================================================

create table if not exists tea_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists rating_dimensions (
  id uuid primary key default gen_random_uuid(),
  tea_type_id uuid not null references tea_types(id) on delete cascade,
  name text not null,
  slug text not null,
  display_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tea_type_id, slug)
);

create table if not exists shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  google_place_id text unique,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create table if not exists teas (
  id uuid primary key default gen_random_uuid(),
  tea_type_id uuid not null references tea_types(id) on delete restrict,
  shop_id uuid references shops(id) on delete set null,
  name text not null,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create index if not exists teas_tea_type_id_idx on teas(tea_type_id);
create index if not exists teas_shop_id_idx on teas(shop_id);

create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  tea_id uuid not null references teas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  overall_score numeric(3,1) check (overall_score is null or (overall_score >= 0 and overall_score <= 10)),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists ratings_tea_id_idx on ratings(tea_id);
create index if not exists ratings_user_id_idx on ratings(user_id);

create table if not exists rating_scores (
  id uuid primary key default gen_random_uuid(),
  rating_id uuid not null references ratings(id) on delete cascade,
  dimension_id uuid not null references rating_dimensions(id) on delete restrict,
  score numeric(3,1) not null check (score >= 0 and score <= 10),
  unique (rating_id, dimension_id)
);

create index if not exists rating_scores_rating_id_idx on rating_scores(rating_id);
create index if not exists rating_scores_dimension_id_idx on rating_scores(dimension_id);

-- =========================================================================
-- Row Level Security
-- =========================================================================
-- Read: any authenticated user.
-- Write: any authenticated user can create teas/shops/ratings.
-- Update/Delete ratings: only the rating's author.
-- tea_types & rating_dimensions: read-only to clients; managed via service role
-- (the admin page uses a server route with service-role key — see lib/supabase/admin.ts).

alter table tea_types enable row level security;
alter table rating_dimensions enable row level security;
alter table shops enable row level security;
alter table teas enable row level security;
alter table ratings enable row level security;
alter table rating_scores enable row level security;

-- tea_types: read-only to authenticated users
drop policy if exists "tea_types_select" on tea_types;
create policy "tea_types_select" on tea_types
  for select to authenticated using (true);

-- rating_dimensions: read-only to authenticated users
drop policy if exists "rating_dimensions_select" on rating_dimensions;
create policy "rating_dimensions_select" on rating_dimensions
  for select to authenticated using (true);

-- shops
drop policy if exists "shops_select" on shops;
create policy "shops_select" on shops
  for select to authenticated using (true);

drop policy if exists "shops_insert" on shops;
create policy "shops_insert" on shops
  for insert to authenticated with check (auth.uid() = created_by or created_by is null);

-- teas
drop policy if exists "teas_select" on teas;
create policy "teas_select" on teas
  for select to authenticated using (true);

drop policy if exists "teas_insert" on teas;
create policy "teas_insert" on teas
  for insert to authenticated with check (auth.uid() = created_by or created_by is null);

-- ratings
drop policy if exists "ratings_select" on ratings;
create policy "ratings_select" on ratings
  for select to authenticated using (true);

drop policy if exists "ratings_insert" on ratings;
create policy "ratings_insert" on ratings
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "ratings_update_own" on ratings;
create policy "ratings_update_own" on ratings
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ratings_delete_own" on ratings;
create policy "ratings_delete_own" on ratings
  for delete to authenticated using (auth.uid() = user_id);

-- rating_scores: tied to the parent rating's owner
drop policy if exists "rating_scores_select" on rating_scores;
create policy "rating_scores_select" on rating_scores
  for select to authenticated using (true);

drop policy if exists "rating_scores_insert" on rating_scores;
create policy "rating_scores_insert" on rating_scores
  for insert to authenticated with check (
    exists (select 1 from ratings r where r.id = rating_id and r.user_id = auth.uid())
  );

drop policy if exists "rating_scores_update_own" on rating_scores;
create policy "rating_scores_update_own" on rating_scores
  for update to authenticated using (
    exists (select 1 from ratings r where r.id = rating_id and r.user_id = auth.uid())
  );

drop policy if exists "rating_scores_delete_own" on rating_scores;
create policy "rating_scores_delete_own" on rating_scores
  for delete to authenticated using (
    exists (select 1 from ratings r where r.id = rating_id and r.user_id = auth.uid())
  );

-- =========================================================================
-- Helpful views
-- =========================================================================

create or replace view tea_average_scores as
select
  t.id as tea_id,
  t.name as tea_name,
  tt.id as tea_type_id,
  tt.name as tea_type_name,
  count(r.id) as rating_count,
  round(avg(r.overall_score)::numeric, 2) as avg_overall
from teas t
join tea_types tt on tt.id = t.tea_type_id
left join ratings r on r.tea_id = t.id
group by t.id, t.name, tt.id, tt.name;

create or replace view dimension_average_scores as
select
  r.tea_id,
  rs.dimension_id,
  rd.name as dimension_name,
  round(avg(rs.score)::numeric, 2) as avg_score,
  count(*) as score_count
from rating_scores rs
join ratings r on r.id = rs.rating_id
join rating_dimensions rd on rd.id = rs.dimension_id
group by r.tea_id, rs.dimension_id, rd.name;
