-- 0005_name_search.sql
-- The 1-arg unaccent() is STABLE, not IMMUTABLE, so it cannot be indexed.
-- The 2-arg unaccent(regdictionary, text) IS immutable; wrap it so the trigram
-- index below is legal.
create or replace function immutable_unaccent(text) returns text
  language sql immutable strict parallel safe as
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
