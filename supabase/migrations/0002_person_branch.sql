-- 0002_person_branch.sql
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table person (
  id uuid primary key default gen_random_uuid(),
  given_names text,
  lineage_name text,
  other_names text[] not null default '{}',
  display_name text not null,
  name_search text,                       -- maintained by trigger in 0005
  sex sex not null default 'unknown',
  birth_date date,
  birth_year int,
  birth_precision date_precision not null default 'unknown',
  death_date date,
  death_precision date_precision not null default 'unknown',
  life_status life_status not null default 'unknown',
  birth_order int,                        -- father's ordering across houses
  birth_order_label text,
  generation_number int,                  -- computed in 0006
  biography text,
  occupation text,
  current_city text,
  current_country text,
  is_founder boolean not null default false,
  verification_status verification_status not null default 'verified',
  data_source text,
  photo_path text,
  notes text,
  created_by uuid,                        -- FK to member added in 0004
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A person must be identifiable, but the record contains entries that have
  -- no given or lineage name yet — "TWINS (names not yet received)" is in the
  -- 2015 document verbatim. Those are real children of the kindred and must be
  -- storable; display_name carries the placeholder until the family supplies
  -- the names. What this forbids is a wholly blank row.
  constraint person_has_a_name check (
    coalesce(
      nullif(btrim(given_names),''),
      nullif(btrim(lineage_name),''),
      nullif(btrim(display_name),'')
    ) is not null
  )
);
create trigger person_set_updated_at before update on person
  for each row execute function set_updated_at();

create table person_title (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references person(id) on delete cascade,
  title text not null,
  title_note text,
  conferred_year int,
  is_current boolean not null default true
);
create index person_title_person_idx on person_title(person_id);

create table branch (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  display_name text,
  parent_branch_id uuid references branch(id),
  founder_person_id uuid references person(id),
  is_primary boolean not null default false,
  description text,
  created_at timestamptz not null default now()
);
create index branch_parent_idx on branch(parent_branch_id);
