-- 0007_graph_functions.sql
-- Postgres owns graph traversal; TypeScript (@uoy/kinship) owns the translation
-- of a path shape into English and Igbo kinship terms.

create or replace function person_ancestors(p uuid)
  returns table(ancestor_id uuid, depth int) language sql stable as $$
  with recursive edges as (
    select child_id, father_id as parent_id from parent_child where father_id is not null
    union all
    select child_id, mother_id from parent_child where mother_id is not null
  ),
  up as (
    select e.parent_id as ancestor_id, 1 as depth from edges e where e.child_id = p
    union
    select e.parent_id, up.depth + 1 from up join edges e on e.child_id = up.ancestor_id where up.depth < 50
  )
  select ancestor_id, min(depth) as depth from up group by ancestor_id;
$$;

create or replace function person_descendants(p uuid)
  returns table(descendant_id uuid, depth int) language sql stable as $$
  with recursive edges as (
    select child_id, father_id as parent_id from parent_child where father_id is not null
    union all
    select child_id, mother_id from parent_child where mother_id is not null
  ),
  down as (
    select e.child_id as descendant_id, 1 as depth from edges e where e.parent_id = p
    union
    select e.child_id, down.depth + 1 from down join edges e on e.parent_id = down.descendant_id where down.depth < 50
  )
  select descendant_id, min(depth) as depth from down group by descendant_id;
$$;

-- "Lowest" = smallest total distance from both people, so the nearest shared
-- forebear wins over Areji Amoke, who is an ancestor of everyone.
create or replace function lowest_common_ancestor(a uuid, b uuid)
  returns table(ancestor_id uuid, depth_a int, depth_b int) language sql stable as $$
  with aa as (select ancestor_id, depth from person_ancestors(a) union all select a, 0),
       bb as (select ancestor_id, depth from person_ancestors(b) union all select b, 0)
  select aa.ancestor_id, aa.depth, bb.depth
  from aa join bb using (ancestor_id)
  order by (aa.depth + bb.depth) asc
  limit 1;
$$;

-- The payload consumed by describeRelationship(). house_id is carried because
-- it is what separates nwanne from nwanna.
create or replace function relationship_path(a uuid, b uuid) returns jsonb language sql stable as $$
  with l as (select * from lowest_common_ancestor(a, b) limit 1),
       ha as (select house_id, father_id, mother_id from parent_child where child_id = a
              and parentage_type='biological' and verification_status<>'disputed' limit 1),
       hb as (select house_id, father_id, mother_id from parent_child where child_id = b
              and parentage_type='biological' and verification_status<>'disputed' limit 1)
  select jsonb_build_object(
    'a', a, 'b', b,
    'lca', (select ancestor_id from l),
    'lcaName', (select display_name from person where id = (select ancestor_id from l)),
    'lcaGeneration', (select generation_number from person where id = (select ancestor_id from l)),
    'depthA', (select depth_a from l),
    'depthB', (select depth_b from l),
    'sexA', (select sex from person where id = a),
    'sexB', (select sex from person where id = b),
    'aHouseId', (select house_id from ha), 'bHouseId', (select house_id from hb),
    'aFatherId', (select father_id from ha), 'bFatherId', (select father_id from hb),
    'aMotherId', (select mother_id from ha), 'bMotherId', (select mother_id from hb)
  );
$$;

create or replace function generations_from(ancestor uuid, p uuid) returns int language sql stable as $$
  select case when p = ancestor then 0
         else (select depth from person_ancestors(p) where ancestor_id = ancestor) end;
$$;
