-- 0003_unions_houses_edges.sql
-- The marriage table is `marital_union`: `union` is a reserved word in SQL.
create table marital_union (
  id uuid primary key default gen_random_uuid(),
  husband_id uuid not null references person(id),
  wife_id uuid references person(id),
  wife_display_name text,
  wife_maiden_family text,
  wife_order int,
  marriage_type marriage_type not null default 'unknown',
  status union_status not null default 'unknown',
  notes text,
  created_at timestamptz not null default now(),
  -- A wife may be recorded by name only: many wives in the 2015 record have no
  -- person row of their own, but the house they founded still must exist.
  constraint union_wife_identified check (
    wife_id is not null or nullif(btrim(wife_display_name),'') is not null
  )
);
create index marital_union_husband_idx on marital_union(husband_id);

-- A house (usokwu) is a wife's house within a polygamous compound. This is the
-- structure that distinguishes nwanne (same mother) from children of the same
-- father by different mothers.
create table house (
  id uuid primary key default gen_random_uuid(),
  union_id uuid not null unique references marital_union(id) on delete cascade,
  husband_id uuid not null references person(id),
  mother_id uuid references person(id),
  mother_display_name text,
  house_name text,
  house_order int,
  created_at timestamptz not null default now()
);
create index house_husband_idx on house(husband_id);

create table parent_child (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references person(id) on delete cascade,
  father_id uuid references person(id),
  mother_id uuid references person(id),
  house_id uuid references house(id),
  parentage_type parentage_type not null default 'biological',
  verification_status verification_status not null default 'verified',
  created_at timestamptz not null default now(),
  constraint pc_distinct check (child_id <> father_id and child_id <> mother_id)
);
-- Exactly one canonical, non-disputed biological edge per child. Disputed edges
-- are exempt so both versions of a contested parentage can coexist until the
-- elders adjudicate — nothing is ever silently overwritten.
create unique index pc_one_bio_edge on parent_child(child_id)
  where parentage_type = 'biological' and verification_status <> 'disputed';
create index parent_child_child_idx on parent_child(child_id);
create index parent_child_father_idx on parent_child(father_id);
create index parent_child_mother_idx on parent_child(mother_id);
