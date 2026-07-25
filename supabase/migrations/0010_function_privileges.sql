-- 0010_function_privileges.sql
--
-- Close the function surface on the Data API.
--
-- 0008 tried to do this with `revoke execute ... from public`. On a bare
-- Postgres that is enough. On Supabase it is NOT: the platform configures
-- `alter default privileges ... grant execute on functions to anon,
-- authenticated`, so every new function receives an EXPLICIT grant to those
-- roles, and revoking from PUBLIC leaves it untouched. The roles have to be
-- named. This was only caught by asking the live database what anon could
-- actually execute — the local checks passed.
--
-- Everything in `public` is reachable at /rest/v1/rpc/<name>, so an unrevoked
-- function is a public API endpoint whether or not anyone meant it to be.

-- ---------------------------------------------------------------------------
-- Trigger functions. Never called directly by anyone — they exist only for the
-- triggers that fire them, and a trigger fires regardless of the caller's
-- EXECUTE privilege. audit_row() in particular is SECURITY DEFINER and writes
-- the log; it must not be reachable from the API at all.
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
  language plpgsql set search_path = public, pg_temp as $$
begin new.updated_at = now(); return new; end $$;

revoke all on function set_updated_at()          from public, anon, authenticated;
revoke all on function audit_row()               from public, anon, authenticated;
revoke all on function person_name_search_trg()  from public, anon, authenticated;
revoke all on function parent_child_regen()      from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Eligibility helpers.
--
-- `authenticated` keeps EXECUTE because the RLS policies call these while
-- evaluating as the caller — without it, every policy on every table fails.
--
-- `anon` does not: no policy an anonymous visitor can reach calls them. The
-- anon-facing policies test plain columns (is_founder, life_status, is_public)
-- and nothing else, deliberately.
-- ---------------------------------------------------------------------------
revoke all on function is_verified()         from public, anon;
revoke all on function is_elder()            from public, anon;
revoke all on function is_developer()        from public, anon;
revoke all on function current_member_role() from public, anon, authenticated;

grant execute on function is_verified(), is_elder(), is_developer() to authenticated;

-- ---------------------------------------------------------------------------
-- Maintenance and graph functions.
--
-- recompute_generations() rewrites every generation number in the record. It is
-- run by the seed and by an elder tool, never by a member, and never by a
-- visitor.
--
-- The traversal functions are SECURITY INVOKER, so RLS still applies to what
-- they can read — but there is no reason to hand an anonymous visitor a
-- lineage-walking endpoint. The app calls them as a signed-in member.
-- ---------------------------------------------------------------------------
revoke all on function recompute_generations() from public, anon, authenticated;

revoke all on function person_ancestors(uuid)             from public, anon;
revoke all on function person_descendants(uuid)           from public, anon;
revoke all on function lowest_common_ancestor(uuid, uuid) from public, anon;
revoke all on function relationship_path(uuid, uuid)      from public, anon;
revoke all on function generations_from(uuid, uuid)       from public, anon;
revoke all on function immutable_unaccent(text)           from public, anon;

grant execute on function
  person_ancestors(uuid), person_descendants(uuid),
  lowest_common_ancestor(uuid, uuid), relationship_path(uuid, uuid),
  generations_from(uuid, uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Future functions.
--
-- The default privilege that caused this is still in place, so anything added
-- later would be exposed the same way. Turn it off for functions so a new
-- helper is private until someone grants it deliberately.
-- ---------------------------------------------------------------------------
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges in schema public revoke execute on functions from authenticated;
