-- 0009_answers_and_settings.sql
--
-- Two things the elders maintain from the dashboard rather than a developer
-- maintaining them in code: answers to open questions about the record, and
-- the community's own settings — chief among them the way home.

-- ---------------------------------------------------------------------------
-- First, make the auditor robust.
--
-- audit_row() read `new.id` directly, so it raised on any table not keyed by a
-- column called `id` — community_setting is keyed by `key`. An audit trigger
-- that fails is worse than one that is merely incomplete: it blocks the write
-- entirely, and the temptation then is to drop the trigger. Read the id out of
-- the row's jsonb instead, and record null where there is no uuid id.
-- ---------------------------------------------------------------------------
create or replace function audit_row() returns trigger
  language plpgsql security definer set search_path = public, pg_temp as $$
declare
  aid uuid;
  eid uuid;
  rec jsonb;
begin
  begin aid := current_setting('app.actor_member_id', true)::uuid; exception when others then aid := null; end;
  rec := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  begin eid := (rec ->> 'id')::uuid; exception when others then eid := null; end;
  insert into audit_log(actor_member_id, action, entity_type, entity_id, before, after)
  values (aid, tg_op, tg_table_name, eid,
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  if tg_op = 'DELETE' then return old; else return new; end if;
end $$;

create type answer_status as enum ('open', 'answered', 'disputed', 'unanswerable');

-- ---------------------------------------------------------------------------
-- Open questions.
--
-- The gaps engine computes what is missing; this is where the answers land.
-- `gap_key` is the engine's stable id (e.g. "life-status:james-onah"), so an
-- answer stays attached to its question across rebuilds.
--
-- Answering is NOT the same as changing the record. An answer is testimony —
-- who said what, and when. Applying it to the lineage stays an elder decision
-- and still passes through the approval queue and the audit log.
-- ---------------------------------------------------------------------------
create table question_answer (
  id uuid primary key default gen_random_uuid(),
  gap_key text not null unique,
  gap_kind text not null,
  subject_person_id uuid references person(id) on delete cascade,
  question text not null,
  answer text,
  status answer_status not null default 'open',
  -- Who gave the answer, in their own person. Oral testimony is the source for
  -- most of this record, and the informant matters as much as the fact.
  answered_by_member_id uuid references member(id),
  informant_name text,
  answered_at timestamptz,
  applied_to_record boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint answer_present_when_answered check (
    status <> 'answered' or nullif(btrim(coalesce(answer,'')),'') is not null
  )
);
create index question_answer_status_idx on question_answer(status);
create index question_answer_subject_idx on question_answer(subject_person_id);
create trigger question_answer_set_updated_at before update on question_answer
  for each row execute function set_updated_at();
create trigger audit_question_answer after insert or update or delete on question_answer
  for each row execute function audit_row();

-- ---------------------------------------------------------------------------
-- Community settings.
--
-- Editable content that is not lineage: the landmark to ask for at Owere, which
-- compound to ask for at Amama, whom to ask for on arrival. A member travelling
-- home should not have to wait for a developer to publish a deployment before
-- the directions are correct.
--
-- `is_public` decides whether an unauthenticated visitor may read it. The way
-- home is public; anything naming a living person's household is not.
-- ---------------------------------------------------------------------------
create table community_setting (
  key text primary key,
  label text not null,
  help text,
  value text,
  group_name text not null default 'general',
  sort_order int not null default 0,
  is_public boolean not null default false,
  updated_by_member_id uuid references member(id),
  updated_at timestamptz not null default now()
);
create trigger community_setting_set_updated_at before update on community_setting
  for each row execute function set_updated_at();
create trigger audit_community_setting after insert or update or delete on community_setting
  for each row execute function audit_row();

-- The questions the platform is currently asking the family, seeded open.
insert into community_setting(key, label, help, group_name, sort_order, is_public) values
  ('way.owere_landmark',
   'The landmark to ask for at Owere Ede-Oballa',
   'A church, market, school or junction that everybody in Ede-Oballa knows. This is what a traveller asks for after the map runs out.',
   'way-home', 10, true),
  ('way.amama_compound',
   'Which compound to ask for at Amama',
   'The compound of Umu Gwuanyi Oyi, named the way a neighbour would name it.',
   'way-home', 20, true),
  ('way.who_to_ask',
   'Whom to ask for on arrival',
   'A person at home who can receive someone who has never been before, and how to reach them.',
   'way-home', 30, false),
  ('way.notes',
   'Anything else a traveller should know',
   'Road conditions, the best time of day to arrive, where transport stops.',
   'way-home', 40, true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Row-level security.
-- ---------------------------------------------------------------------------
alter table question_answer   enable row level security;
alter table community_setting enable row level security;

-- Verified members see the open questions, because anyone in the family may
-- know the answer. Elders write.
create policy qa_read on question_answer for select to authenticated
  using (is_verified() or is_developer());
create policy qa_write on question_answer for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

-- Settings marked public are readable by anyone: a member who has not yet been
-- verified still needs to be able to find their way home.
create policy cs_read_public on community_setting for select to anon
  using (is_public = true);
create policy cs_read_member on community_setting for select to authenticated
  using (is_public = true or is_verified() or is_developer());
create policy cs_write on community_setting for all to authenticated
  using (is_elder() or is_developer()) with check (is_elder() or is_developer());

grant select on community_setting to anon;
grant select on question_answer, community_setting to authenticated;
grant insert, update, delete on question_answer, community_setting to authenticated;
