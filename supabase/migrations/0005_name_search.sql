-- 0005_name_search.sql
-- The 1-arg unaccent() is STABLE, not IMMUTABLE, so it cannot be indexed.
-- The 2-arg unaccent(regdictionary, text) IS immutable; wrap it so the trigram
-- index below is legal.
-- search_path is PINNED. This function is used in an index, so if the path
-- shifted under it the index would quietly disagree with the data. Both schemas
-- are named because Supabase installs extensions into `extensions` while a bare
-- local Postgres puts them in `public`, and this must build on either.
create or replace function immutable_unaccent(text) returns text
  language sql immutable strict parallel safe
  set search_path = public, extensions, pg_temp as
  $$ select unaccent('unaccent'::regdictionary, $1) $$;

-- name_search is the diacritic-folded, lowercased haystack. An elder typing
-- "ugwu" must find "Ụgwụ"; the stored name keeps its diacritics untouched.
create or replace function person_name_search_trg() returns trigger language plpgsql as $$
begin
  new.name_search := lower(immutable_unaccent(
    concat_ws(' ', new.given_names, new.lineage_name, array_to_string(new.other_names, ' '))));
  return new;
end $$;
create trigger person_name_search before insert or update on person
  for each row execute function person_name_search_trg();

create index person_name_search_trgm on person using gin (name_search gin_trgm_ops);
create index person_generation_idx on person(generation_number);
create index person_life_status_idx on person(life_status);
