-- 0012_member_on_signup.sql
--
-- Every sign-in needs a `member` row, or Row-Level Security cannot see the
-- person at all: is_verified() and is_elder() both look up `member` by
-- auth.uid(), so an account without one is indistinguishable from a stranger.
--
-- The row is created UNVERIFIED, and that is the whole point. Proving control
-- of a phone or an email proves control of a phone or an email — nothing more.
-- Part IV of the brief calls this identity level zero. A new account may see
-- exactly what an anonymous visitor sees until the elders say otherwise, and
-- verification is a human act by the kindred, not a side effect of signing up.

create or replace function handle_new_auth_user() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into member (id, role, is_verified, phone)
  values (new.id, 'member', false, new.phone)
  on conflict (id) do nothing;
  return new;
end $$;

-- SECURITY DEFINER because it writes to `member`, which is behind RLS, from a
-- context that has no member row yet — the chicken-and-egg this trigger exists
-- to break. It reads nothing and writes exactly one row keyed to the new user.
revoke all on function handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_auth_user();

-- Anyone already signed up before this trigger existed. Idempotent, so it is
-- safe to leave in the migration history.
insert into member (id, role, is_verified, phone)
select u.id, 'member', false, u.phone
from auth.users u
where not exists (select 1 from member m where m.id = u.id);

-- ---------------------------------------------------------------------------
-- A member may read their own row and maintain their own profile, but must not
-- be able to promote themselves. Standing is granted by elders, never claimed.
--
-- The existing member_write policy is elder-only and stays. This adds a narrow
-- self-update that cannot touch `role` or `is_verified`: the WITH CHECK
-- compares those columns against what they already are, so an attempt to raise
-- them fails rather than silently succeeding.
-- ---------------------------------------------------------------------------
create policy member_update_self on member for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select m.role from member m where m.id = auth.uid())
    and is_verified = (select m.is_verified from member m where m.id = auth.uid())
  );
