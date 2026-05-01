-- Add first_photo to tea_average_scores so listing pages can show thumbnails.
-- Drops and recreates the view to avoid column-rename restrictions.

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
  round(avg(r.overall_score)::numeric, 2)                          as avg_overall,
  (
    select rp.storage_path
    from rating_photos rp
    join ratings r2 on r2.id = rp.rating_id
    where r2.tea_id = t.id
    order by rp.created_at asc
    limit 1
  )                                                                 as first_photo
from teas t
join tea_types tt on tt.id = t.tea_type_id
left join ratings r on r.tea_id = t.id
left join profiles p on p.id = t.created_by
group by t.id, t.name, tt.id, tt.name, t.created_by, p.display_name, p.email;
