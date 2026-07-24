-- 0008_rls.sql
-- Default-deny. A non-eligible caller must get ZERO ROWS FROM THE DATABASE,
-- not rows that the interface then hides.

create or replace function current_member() returns member language sql stable as $$
  select * from member where id = auth.uid();
$$;
create or replace function is_verified() returns boolean language sql stable as $$
  select coalesce((select is_verified from member where id = auth.uid()), false);
$$;
create or replace function is_elder() returns boolean language sql stable as $$
  select coalesce((select role in ('elder','admin') from member where id = auth.uid()), false);
$$;
-- The audited superadmin override. Every action it takes still passes through
-- the audit triggers in 0004.
create or replace function is_developer() returns boolean language sql stable as $$
  select coalesce((select role = 'developer' from member where id = auth.uid()), false);
$$;

alter table person        enable row level security;
alter table person_title  enable row level security;
alter table branch        enable row level security;
alter table marital_union enable row level security;
alter table house         enable row level security;
alter table parent_child  enable row level security;
alter table member        enable row level security;
alter table audit_log     enable row level security;

-- PERSON: an unauthenticated visitor sees only the founding generations and the
-- long dead. No living person is ever exposed to anon.
create policy person_read on person for select using (
  is_developer() or is_verified() or is_founder = true
  or (life_status = 'late' and generation_number is not null and generation_number <= 5)
);
create policy person_write on person for all
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- Verified-read + elder/developer-write tables.
create policy pt_read on person_title for select using (is_verified() or is_developer());
create policy pt_write on person_title for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());
create policy br_read on branch for select using (true);  -- branch names are public structure
create policy br_write on branch for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());
create policy mu_read on marital_union for select using (is_verified() or is_developer());
create policy mu_write on marital_union for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());
create policy ho_read on house for select using (is_verified() or is_developer());
create policy ho_write on house for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());
create policy pc_read on parent_child for select using (is_verified() or is_developer());
create policy pc_write on parent_child for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- MEMBER: self-read, elder/developer read+write.
create policy member_read on member for select using (id = auth.uid() or is_elder() or is_developer());
create policy member_write on member for all using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- AUDIT_LOG: elder/developer read only. Writes arrive via the SECURITY DEFINER
-- trigger, which bypasses RLS; the append-only rules in 0004 stop edits.
create policy audit_read on audit_log for select using (is_elder() or is_developer());
