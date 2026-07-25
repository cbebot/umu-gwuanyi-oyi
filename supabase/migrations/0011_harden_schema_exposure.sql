-- 0011_harden_schema_exposure.sql
--
-- Numbered AFTER 0010_function_privileges deliberately. That migration revokes
-- on public.is_verified() and its siblings by their unqualified names; this one
-- moves those functions into the `private` schema. Run in the other order, the
-- revokes would fail to resolve. The live database applied them this way round
-- and this numbering makes a rebuild from zero do the same.
--
-- Closes every finding from Supabase's own security linter. All of them come
-- down to one thing: `public` is the API schema, so anything living there is
-- reachable over HTTP whether or not that was intended.

-- ---------------------------------------------------------------------------
-- 1. Extensions out of the API schema.
--
-- pg_trgm and unaccent landed in `public` because a bare `create extension`
-- takes the head of the search_path. Indexes and functions reference their
-- objects by OID, so moving them does not invalidate the trigram index.
-- ---------------------------------------------------------------------------
create schema if not exists extensions;

do $$
begin
  if exists (select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace
             where e.extname = 'pg_trgm' and n.nspname = 'public') then
    alter extension pg_trgm set schema extensions;
  end if;
  if exists (select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace
             where e.extname = 'unaccent' and n.nspname = 'public') then
    alter extension unaccent set schema extensions;
  end if;
end $$;

grant usage on schema extensions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Eligibility helpers out of the API schema.
--
-- is_verified(), is_elder() and is_developer() must stay SECURITY DEFINER —
-- they read `member` and are called from member's own RLS policy, so as
-- INVOKER they recurse until Postgres aborts. But being SECURITY DEFINER in
-- `public` also published them at /rest/v1/rpc/, where a signed-in caller could
-- invoke them directly.
--
-- They leak nothing about anyone but the caller, so this is hygiene rather than
-- a breach. Still: a SECURITY DEFINER function has no business being an API
-- endpoint by accident. Moving them to a schema PostgREST does not expose keeps
-- the policies working — policies bind the function by OID — while taking them
-- off the wire.
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from anon, authenticated;
grant usage on schema private to authenticated;

alter function public.is_verified() set schema private;
alter function public.is_elder() set schema private;
alter function public.is_developer() set schema private;
alter function public.current_member_role() set schema private;

-- The policies call these unqualified, so every function that evaluates them
-- needs `private` on its path.
alter function private.is_verified() set search_path = private, public, pg_temp;
alter function private.is_elder() set search_path = private, public, pg_temp;
alter function private.is_developer() set search_path = private, public, pg_temp;
alter function private.current_member_role() set search_path = private, public, pg_temp;

revoke execute on function private.is_verified(), private.is_elder(),
  private.is_developer(), private.current_member_role() from public;
grant execute on function private.is_verified(), private.is_elder(),
  private.is_developer(), private.current_member_role() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. The RLS auto-enable event trigger.
--
-- Not ours, and worth keeping: it turns RLS on for any table created in public,
-- which is the right default for a database holding a family's private record.
-- It only ever ENABLES protection, so it is a safety net rather than a risk.
-- But it should not be callable over the API.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Rebuild the search index against the moved extension.
--
-- The index survives the move because it binds the operator class by OID, but
-- rebuilding it costs nothing here and removes any doubt that an elder typing
-- "ugwu" still finds "Ụgwụ".
-- ---------------------------------------------------------------------------
alter function public.immutable_unaccent(text) set search_path = extensions, public, pg_temp;
alter function public.person_name_search_trg() set search_path = extensions, public, pg_temp;
reindex index person_name_search_trgm;
