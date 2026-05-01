-- Allow authenticated users to update shop records (e.g. backfill city).
-- Shops are shared public data, not private user data.
create policy "shops_update" on shops
  for update to authenticated using (true) with check (true);
