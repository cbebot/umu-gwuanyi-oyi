-- 0006_generations.sql
-- generation_number is computed from the graph, never typed by hand.
-- Generation 1 is the founder and anyone with no recorded parent.
create or replace function recompute_generations() returns void language plpgsql as $$
begin
  with recursive gen as (
    select p.id, 1 as g
    from person p
    where p.is_founder
       or not exists (
         select 1 from parent_child pc
         where pc.child_id = p.id and (pc.father_id is not null or pc.mother_id is not null))
    union all
    select pc.child_id, gen.g + 1
    from gen
    join parent_child pc on (pc.father_id = gen.id or pc.mother_id = gen.id)
    where gen.g < 50
  )
  update person p
  set generation_number = sub.g
  from (select id, min(g) as g from gen group by id) sub
  where sub.id = p.id and p.generation_number is distinct from sub.g;
end $$;

-- Recomputing on every row of a 263-edge seed would be O(n^2). The seed sets
-- app.bulk_load='on', loads, then calls recompute_generations() once.
create or replace function parent_child_regen() returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('app.bulk_load', true), 'off') = 'on' then return null; end if;
  perform recompute_generations();
  return null;
end $$;
create trigger parent_child_regen_trg after insert or update or delete on parent_child
  for each statement execute function parent_child_regen();
