-- 0014_revoke_default_grants.sql
--
-- Take back what Supabase gives away.
--
-- A hosted Supabase project ships with this standing instruction on schema
-- public:
--
--   alter default privileges in schema public
--     grant all on tables to postgres, anon, authenticated, service_role;
--
-- "All" means all: insert, select, update, delete, truncate, references and
-- trigger. Every table any migration has ever created in public was handed the
-- full set to anonymous and authenticated traffic at the moment of creation.
-- Auditing the live database found it true of all twelve tables — person,
-- parent_child, member, audit_log, and even schema_migrations.
--
-- Row-level security has been holding the line, and holding it correctly: the
-- policies in 0008 are default-deny and most tables have no write policy at
-- all, so the granted writes were refused row by row.
--
-- Except for one verb. TRUNCATE IS NOT SUBJECT TO ROW-LEVEL SECURITY. Postgres
-- exempts it: policies filter select, insert, update and delete, and truncate
-- passes straight through. So `anon` held an unfiltered TRUNCATE on the
-- kindred's entire record. PostgREST does not expose truncate over HTTP, so
-- there was no route to it through the Data API as it stands — but a protection
-- that rests on the current API not happening to offer the verb is not a
-- protection, and this is the only written record the family has.
--
-- So: revoke everything, then re-grant precisely what 0008, 0009 and 0013
-- meant to give. The list below is the whole access surface of this database in
-- one place, which is worth more than the sum of the grants scattered across
-- the three migrations that made them.

-- ---------------------------------------------------------------------------
-- 1. Take it all back.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Give back exactly what the product needs, and nothing else.
--
-- Note what no role receives anywhere below: TRUNCATE, REFERENCES, TRIGGER.
-- Nothing in the application needs to empty a table, hang a foreign key off
-- one, or attach a trigger to one. Those are the privileges of a migration,
-- and migrations do not run as anon.
-- ---------------------------------------------------------------------------

-- An unauthenticated visitor. Reads only, and only what 0008's policies already
-- contemplate: the founders and the long dead, the branch names, and the way
-- home. The policies decide the rows; this decides that the reach exists at all.
grant select on person, branch, community_setting to anon;

-- A signed-in member. The policies still decide whether they are verified and
-- therefore what they may see — this is reach, not permission.
grant select on
  person, person_title, branch, marital_union, house, parent_child,
  member, audit_log, question_answer, community_setting, membership_claim
  to authenticated;

-- Writes, for the tables an elder edits through the application. Elder-only is
-- enforced by the policies in 0008 and 0009; without the grant those policies
-- would never be reached.
grant insert, update, delete on
  person, person_title, branch, marital_union, house, parent_child,
  member, question_answer, community_setting
  to authenticated;

-- audit_log: SELECT only, granted above. It is written by the SECURITY DEFINER
-- trigger in 0004, which bypasses RLS, and the append-only rules there stop
-- edits regardless. No role needs to write it directly.

-- membership_claim: SELECT only, granted above. Every transition goes through
-- the functions in 0013 so the state machine has one implementation.

-- claim_question holds the challenge answers and is granted to nobody at all.
-- Restated here rather than left to 0013 because the blanket revoke above and
-- this line are now the complete story for that table.
revoke all on claim_question from anon, authenticated;

-- schema_migrations is this repository's own bookkeeping, not the family's
-- record. It is not application data and no API role has any business reading
-- it. Left with nothing by the revoke above.

-- Sequences: nothing in the schema uses a sequence an API role must advance.
-- Every primary key is a uuid with a default, and audit_log's identity column
-- is written by the trigger, which runs as its definer.

-- ---------------------------------------------------------------------------
-- 3. Stop it happening again.
--
-- The revoke above fixes the tables that exist. This changes the default for
-- the tables that do not exist yet, so the next migration to create one starts
-- closed and has to open it deliberately.
--
-- This binds to the role that runs migrations (postgres). Supabase's own
-- default-privilege entry is owned by supabase_admin and is not ours to alter;
-- objects created by our migrations are created as postgres, which is what this
-- covers. Anything created by the dashboard will still arrive wide open, which
-- is one more reason the schema is only ever changed by a file in this
-- directory.
-- ---------------------------------------------------------------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
