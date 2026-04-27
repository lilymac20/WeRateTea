-- WeRateTea seed data: initial tea types and rating dimensions.
-- Run this AFTER 0001_init.sql, in the Supabase SQL editor.

insert into tea_types (name, slug) values
  ('Chai', 'chai'),
  ('Matcha', 'matcha'),
  ('Bubble Tea', 'bubble-tea')
on conflict (slug) do nothing;

-- Chai dimensions
insert into rating_dimensions (tea_type_id, name, slug, display_order)
select id, x.name, x.slug, x.ord
from tea_types tt
cross join lateral (values
  ('Spice balance', 'spice-balance', 1),
  ('Sweetness', 'sweetness', 2),
  ('Creaminess', 'creaminess', 3),
  ('Tea strength', 'tea-strength', 4)
) as x(name, slug, ord)
where tt.slug = 'chai'
on conflict (tea_type_id, slug) do nothing;

-- Matcha dimensions
insert into rating_dimensions (tea_type_id, name, slug, display_order)
select id, x.name, x.slug, x.ord
from tea_types tt
cross join lateral (values
  ('Strength', 'strength', 1),
  ('Flavor', 'flavor', 2),
  ('Bitterness', 'bitterness', 3),
  ('Color', 'color', 5)
) as x(name, slug, ord)
where tt.slug = 'matcha'
on conflict (tea_type_id, slug) do nothing;

-- Bubble Tea dimensions
insert into rating_dimensions (tea_type_id, name, slug, display_order)
select id, x.name, x.slug, x.ord
from tea_types tt
cross join lateral (values
  ('Tea flavor', 'tea-flavor', 1),
  ('Sweetness', 'sweetness', 2),
  ('Creaminess', 'creaminess', 3),
  ('Boba chew', 'boba-chew', 4),
  ('Boba flavor', 'boba-flavor', 5),
) as x(name, slug, ord)
where tt.slug = 'bubble-tea'
on conflict (tea_type_id, slug) do nothing;
