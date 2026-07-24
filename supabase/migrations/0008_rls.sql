-- 0008_rls.sql
-- Default-deny. A non-eligible caller must get ZERO ROWS FROM THE DATABASE,
-- not rows that the interface then hides.

-- ---------------------------------------------------------------------------
-- Eligibility helpers.
--
-- These MUST be SECURITY DEFINER. They read `member`, and they are called from
-- `member`'s own RLS policy — as SECURITY INVOKER they would re-enter that
-- policy, call themselves again, and Postgres aborts the query with a stack
-- overflow. Every authenticated read in the product would fail.
--
-- SECURITY DEFINER is safe here specifically because each function reports only
-- on the *caller* (auth.uid()) and returns a boolean. None of them accepts an
-- argument, so there is no way to ask about anyone else. search_path is pinned
-- so the function body cannot be redirected by a caller-controlled path.
-- ---------------------------------------------------------------------------
create or replace function is_verified() returns boolean
  language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select is_verified from member where id = auth.uid()), false);
$$;

create or replace function is_elder() returns boolean
  language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select role in ('elder','admin') from member where id = auth.uid()), false);
$$;

-- The audited superadmin override. Every action it permits still passes through
-- the audit triggers in 0004.
create or replace function is_developer() returns boolean
  language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select role = 'developer' from member where id = auth.uid()), false);
$$;

create or replace function current_member_role() returns member_role
  language sql stable security definer set search_path = public, pg_temp as $$
  select role from member where id = auth.uid();
$$;

-- Postgres grants EXECUTE to PUBLIC on every new function, which would make
-- these callable by unauthenticated traffic. They leak nothing about anyone but
-- the caller, but there is no reason for anon to hold them.
revoke execute on function is_verified(), is_elder(), is_developer(), current_member_role() from public;
grant execute on function is_verified(), is_elder(), is_developer(), current_member_role() to authenticated;

alter table person        enable row level security;
alter table person_title  enable row level security;
alter table branch        enable row level security;
alter table marital_union enable row level security;
alter table house         enable row level security;
alter table parent_child  enable row level security;
alter table member        enable row level security;
alter table audit_log     enable row level security;

-- ---------------------------------------------------------------------------
-- Policies.
--
-- Every policy names its roles with TO. Without it a policy applies to PUBLIC,
-- which is broader than intended and makes the access model hard to read.
-- Write policies carry both USING and WITH CHECK: USING alone would let a
-- permitted caller rewrite a row into a state they could not have created.
-- ---------------------------------------------------------------------------

-- PERSON: an unauthenticated visitor sees only the founding generations and the
-- long dead. No living person is ever exposed to anon.
create policy person_read_public on person for select to anon
  using (
    is_founder = true
    or (life_status = 'late' and generation_number is not null and generation_number <= 5)
  );
create policy person_read_member on person for select to authenticated
  using (
    is_verified() or is_developer()
    or is_founder = true
    or (life_status = 'late' and generation_number is not null and generation_number <= 5)
  );
create policy person_write on person for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- Verified-read + elder/developer-write tables.
create policy pt_read on person_title for select to authenticated
  using (is_verified() or is_developer());
create policy pt_write on person_title for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- Branch names are the public structure of the kindred — no personal data.
create policy br_read on branch for select to anon, authenticated using (true);
create policy br_write on branch for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

create policy mu_read on marital_union for select to authenticated
  using (is_verified() or is_developer());
create policy mu_write on marital_union for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

create policy ho_read on house for select to authenticated
  using (is_verified() or is_developer());
create policy ho_write on house for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

create policy pc_read on parent_child for select to authenticated
  using (is_verified() or is_developer());
create policy pc_write on parent_child for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- MEMBER: self-read, elder/developer read+write.
create policy member_read on member for select to authenticated
  using (id = auth.uid() or is_elder() or is_developer());
create policy member_write on member for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- AUDIT_LOG: elder/developer read only. Writes arrive via the SECURITY DEFINER
-- trigger, which bypasses RLS; the append-only rules in 0004 stop edits.
create policy audit_read on audit_log for select to authenticated
  using (is_elder() or is_developer());

-- ---------------------------------------------------------------------------
-- Data API grants.
--
-- RLS decides which ROWS are visible; it does not grant access to the table at
-- all. Without these the API roles cannot reach the tables, and a future
-- developer debugging "permission denied" is one step from disabling RLS to
-- make it go away. Grant the reach, and let RLS do the deciding.
--
-- anon gets SELECT only, and only on tables whose policies contemplate it.
-- Nothing grants anon write anywhere.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on person, branch to anon;
grant select on person, person_title, branch, marital_union, house, parent_child, member, audit_log
  to authenticated;
grant insert, update, delete on person, person_title, branch, marital_union, house, parent_child, member
  to authenticated;
