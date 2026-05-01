-- rating_photos: stores references to uploaded photos for a rating.
-- Photos are stored in Supabase Storage bucket "rating-photos".

-- =========================================================================
-- Storage bucket
-- =========================================================================

insert into storage.buckets (id, name, public)
values ('rating-photos', 'rating-photos', true)
on conflict (id) do nothing;

-- Storage RLS: anyone authenticated can read; uploader owns by user-id prefix.
drop policy if exists "rating_photos_storage_select" on storage.objects;
create policy "rating_photos_storage_select" on storage.objects
  for select using (bucket_id = 'rating-photos');

drop policy if exists "rating_photos_storage_insert" on storage.objects;
create policy "rating_photos_storage_insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'rating-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "rating_photos_storage_delete" on storage.objects;
create policy "rating_photos_storage_delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'rating-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =========================================================================
-- Table
-- =========================================================================

create table if not exists rating_photos (
  id uuid primary key default gen_random_uuid(),
  rating_id uuid not null references ratings(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists rating_photos_rating_id_idx on rating_photos(rating_id);

-- =========================================================================
-- Row Level Security
-- =========================================================================

alter table rating_photos enable row level security;

drop policy if exists "rating_photos_select" on rating_photos;
create policy "rating_photos_select" on rating_photos
  for select to authenticated using (true);

drop policy if exists "rating_photos_insert" on rating_photos;
create policy "rating_photos_insert" on rating_photos
  for insert to authenticated with check (
    exists (select 1 from ratings r where r.id = rating_id and r.user_id = auth.uid())
  );

drop policy if exists "rating_photos_delete_own" on rating_photos;
create policy "rating_photos_delete_own" on rating_photos
  for delete to authenticated using (
    exists (select 1 from ratings r where r.id = rating_id and r.user_id = auth.uid())
  );
