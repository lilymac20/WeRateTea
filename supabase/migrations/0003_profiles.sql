-- profiles: mirrors auth.users so queries can join display info without
-- accessing the auth schema directly from client queries.

create table if not exists profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text,
  display_name text
);

-- Backfill existing users
insert into profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Auto-populate when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- RLS
alter table profiles enable row level security;

drop policy if exists "profiles_select" on profiles;
create policy "profiles_select" on profiles
  for select to authenticated using (true);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Rebuild tea_average_scores to include the creator's display name
-- (must drop first because CREATE OR REPLACE cannot rename or reorder existing columns)
drop view if exists tea_average_scores;
create view tea_average_scores as
select
  t.id                                                              as tea_id,
  t.name                                                            as tea_name,
  tt.id                                                             as tea_type_id,
  tt.name                                                           as tea_type_name,
  t.created_by,
  coalesce(p.display_name, split_part(p.email, '@', 1), 'Unknown') as creator_display,
  count(r.id)                                                       as rating_count,
  round(avg(r.overall_score)::numeric, 2)                          as avg_overall
from teas t
join tea_types tt on tt.id = t.tea_type_id
left join ratings r on r.tea_id = t.id
left join profiles p on p.id = t.created_by
group by t.id, t.name, tt.id, tt.name, t.created_by, p.display_name, p.email;
