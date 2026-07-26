-- 0013_membership_claims.sql
--
-- How a person already written in the record proves that they are the one
-- holding the phone.
--
-- The problem is specific to a kindred and not to software generally. Almost
-- nobody signing in is a new person: they are already on page eleven of the
-- 2015 document, written down by an uncle twenty years ago. So this is not
-- registration. It is recognition — a member finds the row that is already
-- theirs and asks the family to confirm it.
--
-- Three obstacles, and this migration answers each:
--
--   1. Names repeat. There are several Chukwuemekas, several Ugwus, several
--      Adas. A claimant must be shown enough to pick the right row and no more.
--
--   2. Anyone can type a name. So the platform asks something only the family
--      would know, drawn from data the claimant has not been shown.
--
--   3. No algorithm can settle who belongs to a family. The family can. So the
--      last word is two people's: the head of the branch and an elder.
--
-- The one design decision worth stating plainly, because it looks like a bug:
-- FAILING THE KNOWLEDGE CHALLENGE DOES NOT REJECT THE CLAIM. An eighty-year-old
-- man in Amama who is unquestionably who he says he is may not remember his
-- father's mother's name. A stranger with a photocopy of the document might.
-- The score is testimony offered to the elders, not a gate that stands in front
-- of them. Treating it as a gate would lock out exactly the members whose
-- standing is least in doubt.

create type claim_status as enum ('draft', 'awaiting_review', 'approved', 'rejected', 'withdrawn');

-- ---------------------------------------------------------------------------
-- The claim.
-- ---------------------------------------------------------------------------
create table membership_claim (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references member(id) on delete cascade,
  person_id uuid not null references person(id) on delete cascade,
  status claim_status not null default 'draft',

  -- In the claimant's own words: "I am the son of Ezugwuja". Free text on
  -- purpose. It is read by a human who knows the family, and it is often the
  -- single most useful thing on the review screen.
  stated_relationship text,

  -- The challenge, recorded rather than enforced. challenge_total is stored
  -- alongside the score because the number of questions depends on how much of
  -- the record around that person is filled in — "2 of 3" and "2 of 4" are
  -- different pieces of evidence.
  challenge_score int,
  challenge_total int,
  challenge_taken_at timestamptz,

  -- Two approvals, by two different people, neither of them the claimant.
  branch_approved_by uuid references member(id),
  branch_approved_at timestamptz,
  elder_approved_by uuid references member(id),
  elder_approved_at timestamptz,

  decided_at timestamptz,
  decision_note text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One person cannot stand as both approvals. This is the whole point of
  -- requiring two: a single person, however senior, is a single point of
  -- failure and a single point of pressure.
  constraint claim_two_distinct_approvers check (
    branch_approved_by is null
    or elder_approved_by is null
    or branch_approved_by <> elder_approved_by
  ),
  -- Neither approver may be the claimant.
  constraint claim_no_self_approval check (
    member_id <> coalesce(branch_approved_by, '00000000-0000-0000-0000-000000000000'::uuid)
    and member_id <> coalesce(elder_approved_by, '00000000-0000-0000-0000-000000000000'::uuid)
  )
);

-- A member may have only one claim in flight. Without this, a claimant who
-- failed a challenge could simply start again against a different person until
-- one stuck — which is precisely the attack the challenge exists to raise the
-- cost of.
create unique index claim_one_live_per_member on membership_claim(member_id)
  where status in ('draft', 'awaiting_review');

-- A person in the record belongs to exactly one account. Two people claiming
-- the same row is the collision that matters most, and the database refuses it
-- rather than leaving it to be noticed later.
create unique index claim_one_approved_per_person on membership_claim(person_id)
  where status = 'approved';

create index claim_status_idx on membership_claim(status);
create index claim_person_idx on membership_claim(person_id);

create trigger membership_claim_set_updated_at before update on membership_claim
  for each row execute function set_updated_at();
create trigger audit_membership_claim after insert or update or delete on membership_claim
  for each row execute function audit_row();

-- ---------------------------------------------------------------------------
-- The questions.
--
-- correct_index lives in this table, and this table is never granted to any API
-- role. Not SELECT, not anything. RLS is row-level; it cannot hide a column, so
-- a policy permitting the claimant to read their own questions would hand them
-- the answers. Every route to this data goes through a function below that
-- projects the safe columns only.
-- ---------------------------------------------------------------------------
create table claim_question (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references membership_claim(id) on delete cascade,
  question_number int not null,
  kind text not null,
  prompt text not null,
  options text[] not null,
  correct_index int not null,
  chosen_index int,
  unique (claim_id, question_number)
);
create index claim_question_claim_idx on claim_question(claim_id);

-- ---------------------------------------------------------------------------
-- Who may give which approval.
-- ---------------------------------------------------------------------------
create or replace function private.is_family_head() returns boolean
  language sql stable security definer set search_path = private, public, pg_temp as $$
  select coalesce((select role in ('family_head','elder','admin') from member where id = auth.uid()), false);
$$;
revoke execute on function private.is_family_head() from public;
grant execute on function private.is_family_head() to authenticated;

-- ---------------------------------------------------------------------------
-- Finding yourself: the disambiguation search.
--
-- This must be SECURITY DEFINER, and the reason is the shape of the whole
-- product. A claimant is by definition not yet verified, so RLS shows them the
-- founders and the long dead and nothing else — they cannot see the row they
-- are trying to claim. The search has to reach past the policy that is there to
-- protect the very people it is searching.
--
-- So the projection is the security boundary, and it is deliberately mean:
--
--   * the name, because they typed it;
--   * the father's name and the generation, because that is the minimum that
--     separates one Chukwuemeka from another, and it is what a relative asking
--     "which Chukwuemeka?" would themselves say;
--   * nothing else. No life status, no occupation, no city, no photograph, no
--     mother, no children — the mother in particular is withheld because it is
--     asked about in the challenge two steps later.
--
-- Three further limits keep this from becoming a way to read the record by
-- typing letters: a minimum of three characters so the index cannot be walked
-- one letter at a time, a hard cap of ten rows, and people who are already
-- claimed are dropped from the results.
-- ---------------------------------------------------------------------------
create or replace function claim_search(q text)
  returns table(person_id uuid, display_name text, father_name text, generation int)
  language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select p.id,
         p.display_name,
         f.display_name as father_name,
         p.generation_number
  from person p
  left join parent_child pc
    on pc.child_id = p.id
   and pc.parentage_type = 'biological'
   and pc.verification_status <> 'disputed'
  left join person f on f.id = pc.father_id
  where length(btrim(coalesce(q, ''))) >= 3
    and auth.uid() is not null
    and p.name_search like '%' || immutable_unaccent(lower(btrim(q))) || '%'
    and not exists (
      select 1 from membership_claim c
      where c.person_id = p.id and c.status = 'approved'
    )
  order by
    -- A name that starts with what was typed comes first; a member looking for
    -- themselves usually types the beginning of their own name.
    (p.name_search like immutable_unaccent(lower(btrim(q))) || '%') desc,
    p.generation_number nulls last,
    p.display_name
  limit 10;
$$;
revoke execute on function claim_search(text) from public, anon;
grant execute on function claim_search(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Building the challenge.
--
-- Every question follows one rule: the answer must be something the claimant
-- has NOT been shown. The search above deliberately reveals the father, so the
-- father is never asked about. What is asked about is the mother, the paternal
-- grandfather, and the siblings — the parts of a family that a member knows
-- because they lived them, and that a stranger holding the 2015 document would
-- have to work to reconstruct.
--
-- Decoys are drawn from the same generation of the same kindred, so they cannot
-- be eliminated by style, era, or the shape of the name. A decoy called
-- "Chinwe" among real answers called "Ugwuoke" would give the game away.
-- ---------------------------------------------------------------------------
create or replace function private.claim_build_questions(p_claim_id uuid, p_person_id uuid)
  returns int
  language plpgsql security definer set search_path = private, public, pg_temp as $$
declare
  v_pos int := 0;
  v_father uuid;
  v_house uuid;
  v_father_gen int;
  v_self_name text;
  v_answer text;
  v_options text[];
  v_correct int;
begin
  select pc.father_id, pc.house_id
    into v_father, v_house
  from parent_child pc
  where pc.child_id = p_person_id
    and pc.parentage_type = 'biological'
    and pc.verification_status <> 'disputed'
  limit 1;

  -- The claimant's own name, which the disambiguation screen has already shown
  -- them. Nothing that appears inside it may serve as a correct answer below —
  -- see the guards on each question.
  select lower(display_name) into v_self_name from person where id = p_person_id;

  select generation_number into v_father_gen from person where id = v_father;

  -- 1. The mother — the single strongest discriminator in a polygamous
  --    compound. It is the difference between nwanne and nwanna, and it is
  --    precisely what a stranger reading a father-ordered document does not
  --    have.
  --
  --    Read through the house, not through parent_child.mother_id. In this
  --    record mother_id is empty on all 265 edges and wife_id is empty on all
  --    64 unions: the 2015 document names wives, but it does not give them
  --    entries of their own, so they exist only as marital_union
  --    .wife_display_name. The path child -> house -> union is the only route
  --    to a mother's name, and it reaches 220 of the 265 people.
  --
  --    A question built on mother_id would have compiled, run, and silently
  --    produced nothing — losing the best question in the set without any
  --    error to notice.
  if v_house is not null then
    select u.wife_display_name into v_answer
    from house h join marital_union u on u.id = h.union_id
    where h.id = v_house;

    -- The same guard as the sibling question below. A wife keeps her maiden
    -- family name, so this almost never fires — but "almost never" is not a
    -- reason to let it through when it does.
    if v_answer is not null and strpos(v_self_name, lower(btrim(v_answer))) > 0 then
      v_answer := null;
    end if;

    if v_answer is not null then
      -- Decoys: wives of other men of the father's own generation, so that no
      -- option can be ruled out by era or by the shape of the name.
      select array_agg(w order by random()) into v_options
      from (
        -- GROUP BY rather than DISTINCT: a SELECT DISTINCT may not order by an
        -- expression outside its select list, and random() is exactly that.
        -- Grouping deduplicates the same wife appearing across several unions
        -- while leaving the shuffle legal.
        select u2.wife_display_name as w
        from marital_union u2
        join person hu on hu.id = u2.husband_id
        where u2.wife_display_name is not null
          and u2.wife_display_name <> v_answer
          and hu.generation_number is not distinct from v_father_gen
        group by u2.wife_display_name
        order by random() limit 3
      ) d;

      if coalesce(array_length(v_options, 1), 0) = 3 then
        v_options := v_options || v_answer;
        select array_agg(o order by random()) into v_options from unnest(v_options) o;
        v_correct := array_position(v_options, v_answer);
        v_pos := v_pos + 1;
        insert into claim_question(claim_id, question_number, kind, prompt, options, correct_index)
        values (p_claim_id, v_pos, 'mother',
                'Whose house were you born into — who is your mother?', v_options, v_correct);
      end if;
    end if;
  end if;

  -- ------------------------------------------------------------------------
  -- NOT ASKED: the paternal grandfather, or any other ancestor in the male
  -- line.
  --
  -- An earlier version of this function asked "who was the father of your
  -- father?", on the reasoning that it reached one generation further back than
  -- the disambiguation screen had revealed. It is worthless here, and the
  -- reason is the naming system rather than anything about the code.
  --
  -- A name in this record IS the male line, written out. "Ugwu Onah Nwa Ezugwu
  -- Nwa Aroke" says Ugwu, son of Onah, son of Ezugwu, son of Aroke. The
  -- grandfather is the third word of the claimant's own name, printed on the
  -- screen they are looking at. Against decoys drawn from other houses — all
  -- ending "Ngwoke Oyi" while the answer ends "Nwa Aroke" — the question could
  -- be answered by matching the suffix, by somebody who had never heard of the
  -- family.
  --
  -- A challenge whose answers are printed on the page is decoration. Anything
  -- the patronymic already publishes is not a secret and cannot be asked.
  -- ------------------------------------------------------------------------

  -- 2. A brother or sister — BY GIVEN NAME ONLY.
  --
  --    The same leak sinks the obvious form of this question: every true
  --    sibling ends in the same lineage chain as the claimant, and every decoy
  --    from another house ends in a different one, so full display names make
  --    it a spelling exercise. Given names have no such tail. "Nkwooja",
  --    "Ukamaka", "Everestus", "Ugwu" stand on their own, and only somebody who
  --    knows the household can tell which one is theirs.
  --
  --    Decoys come from the same generation and explicitly from a DIFFERENT
  --    father, so no decoy can accidentally be a true sibling. A question with
  --    two right answers is worse than no question: it penalises exactly the
  --    person who knows the family best.
  if v_father is not null then
    -- The guard: skip any sibling whose given name already appears inside the
    -- claimant's own display name. Igbo families name sons for their
    -- grandfathers, so a true brother is quite often called after an ancestor
    -- who is written into the claimant's patronymic — "Nkwooja Onah Nwa Ezugwu
    -- Nwa Aroke" really does have a brother given the name Ezugwu. Offering him
    -- as the answer would put the solution back on the screen by a different
    -- route than the one closed above. Where no sibling passes the guard, the
    -- question is simply not asked; a challenge of two sound questions is worth
    -- more than three with one that can be guessed.
    select nullif(btrim(p.given_names), '') into v_answer
    from parent_child pc join person p on p.id = pc.child_id
    where pc.father_id = v_father
      and pc.child_id <> p_person_id
      and pc.parentage_type = 'biological'
      and nullif(btrim(p.given_names), '') is not null
      and strpos(v_self_name, lower(btrim(p.given_names))) = 0
    order by random() limit 1;

    if v_answer is not null then
      select array_agg(g order by random()) into v_options
      from (
        select nullif(btrim(p.given_names), '') as g
        from person p
        join parent_child pc on pc.child_id = p.id
        where pc.father_id is distinct from v_father
          and nullif(btrim(p.given_names), '') is not null
          and nullif(btrim(p.given_names), '') <> v_answer
          and p.generation_number is not distinct from
              (select generation_number from person where id = p_person_id)
        group by nullif(btrim(p.given_names), '')
        order by random() limit 3
      ) d;

      if coalesce(array_length(v_options, 1), 0) = 3 then
        v_options := v_options || v_answer;
        select array_agg(o order by random()) into v_options from unnest(v_options) o;
        v_correct := array_position(v_options, v_answer);
        v_pos := v_pos + 1;
        insert into claim_question(claim_id, question_number, kind, prompt, options, correct_index)
        values (p_claim_id, v_pos, 'sibling',
                'Which of these is your brother or your sister?', v_options, v_correct);
      end if;
    end if;
  end if;

  -- 3. How many children were born in your mother's house.
  --
  --    A number appears in no name at all, so this one is immune to the leak
  --    above by construction. It is also the question a member answers without
  --    thinking and a stranger cannot answer at all: you know how many of you
  --    grew up in that house.
  --
  --    Decoys are the neighbouring counts, which is what makes it hard — being
  --    out by one is the commonest honest mistake, and offering 1/2/3/4 when
  --    the answer is 3 gives nothing away by shape.
  if v_house is not null then
    select count(*)::int into v_correct from parent_child where house_id = v_house;
    if v_correct >= 1 then
      v_answer := v_correct::text;
      select array_agg(n::text order by random()) into v_options
      from (
        select n from generate_series(greatest(1, v_correct - 2), v_correct + 3) n
        where n <> v_correct
        order by abs(n - v_correct) limit 3
      ) d;

      if coalesce(array_length(v_options, 1), 0) = 3 then
        v_options := v_options || v_answer;
        select array_agg(o order by random()) into v_options from unnest(v_options) o;
        v_correct := array_position(v_options, v_answer);
        v_pos := v_pos + 1;
        insert into claim_question(claim_id, question_number, kind, prompt, options, correct_index)
        values (p_claim_id, v_pos, 'house_size',
                'How many children were born in your mother''s house, counting yourself?',
                v_options, v_correct);
      end if;
    end if;
  end if;

  return v_pos;
end $$;

-- ---------------------------------------------------------------------------
-- Starting a claim.
-- ---------------------------------------------------------------------------
create or replace function claim_begin(p_person_id uuid, p_stated text default null)
  returns uuid
  language plpgsql security definer set search_path = private, public, pg_temp as $$
declare
  v_member uuid := auth.uid();
  v_claim uuid;
  v_total int;
begin
  if v_member is null then
    raise exception 'You must be signed in to make a claim.' using errcode = '42501';
  end if;

  -- A member who is already attached to a person has nothing to claim. Silently
  -- allowing a second claim would let a verified member quietly move themselves
  -- onto someone else's row.
  if exists (select 1 from member where id = v_member and person_id is not null) then
    raise exception 'Your account is already attached to someone in the record.' using errcode = '42501';
  end if;

  if exists (select 1 from membership_claim where person_id = p_person_id and status = 'approved') then
    raise exception 'Somebody has already been confirmed as that person.' using errcode = '23505';
  end if;

  -- Replace any earlier unfinished attempt by the same member rather than
  -- colliding with the one-live-claim index. Withdrawing is the honest record
  -- of what happened: the attempt existed, and the audit log keeps it.
  update membership_claim
     set status = 'withdrawn', decided_at = now()
   where member_id = v_member and status in ('draft', 'awaiting_review');

  insert into membership_claim(member_id, person_id, stated_relationship)
  values (v_member, p_person_id, nullif(btrim(coalesce(p_stated, '')), ''))
  returning id into v_claim;

  v_total := private.claim_build_questions(v_claim, p_person_id);
  update membership_claim set challenge_total = v_total where id = v_claim;

  return v_claim;
end $$;
revoke execute on function claim_begin(uuid, text) from public, anon;
grant execute on function claim_begin(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Reading the questions — without the answers.
--
-- correct_index is not in the return type. That is the entire security of the
-- challenge, and it is enforced by the function signature rather than by a
-- convention somebody could forget.
-- ---------------------------------------------------------------------------
create or replace function claim_questions(p_claim_id uuid)
  returns table(question_number int, prompt text, options text[])
  language sql stable security definer set search_path = public, pg_temp as $$
  select q.question_number, q.prompt, q.options
  from claim_question q
  join membership_claim c on c.id = q.claim_id
  where q.claim_id = p_claim_id
    and c.member_id = auth.uid()      -- your own claim only
  order by q.question_number;
$$;
revoke execute on function claim_questions(uuid) from public, anon;
grant execute on function claim_questions(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Answering, and sending the claim to the family.
--
-- Grading happens here, in one shot, and the claimant is never told which
-- individual answers were wrong — only the total. Per-question feedback would
-- turn the challenge into a guessing game solvable by repetition.
--
-- Note what this does NOT do: it does not reject. Whatever the score, the claim
-- goes to the elders. See the note at the top of this file.
-- ---------------------------------------------------------------------------
create or replace function claim_submit(p_claim_id uuid, p_answers int[])
  returns table(score int, total int)
  language plpgsql security definer set search_path = private, public, pg_temp as $$
declare
  v_member uuid := auth.uid();
  v_score int := 0;
  v_total int := 0;
  q record;
begin
  if not exists (
    select 1 from membership_claim
    where id = p_claim_id and member_id = v_member and status = 'draft'
  ) then
    raise exception 'That claim is not yours, or it has already been sent.' using errcode = '42501';
  end if;

  for q in select * from claim_question where claim_id = p_claim_id order by question_number loop
    v_total := v_total + 1;
    update claim_question
       set chosen_index = p_answers[q.question_number]
     where id = q.id;
    if p_answers[q.question_number] is not distinct from q.correct_index then
      v_score := v_score + 1;
    end if;
  end loop;

  update membership_claim
     set status = 'awaiting_review',
         challenge_score = v_score,
         challenge_total = v_total,
         challenge_taken_at = now()
   where id = p_claim_id;

  return query select v_score, v_total;
end $$;
revoke execute on function claim_submit(uuid, int[]) from public, anon;
grant execute on function claim_submit(uuid, int[]) to authenticated;

-- ---------------------------------------------------------------------------
-- The two approvals.
--
-- `p_as` is 'branch' or 'elder'. A family head gives the first, an elder the
-- second, and the constraints on the table stop one person giving both or a
-- claimant approving themselves.
--
-- The account is attached to the person only when both approvals are in. Until
-- then the claim sits visible to reviewers and invisible to everyone else.
-- ---------------------------------------------------------------------------
create or replace function claim_review(p_claim_id uuid, p_as text, p_approve boolean, p_note text default null)
  returns claim_status
  language plpgsql security definer set search_path = private, public, pg_temp as $$
declare
  v_member uuid := auth.uid();
  v_claim membership_claim;
  v_status claim_status;
begin
  select * into v_claim from membership_claim where id = p_claim_id;
  if not found then
    raise exception 'No such claim.' using errcode = 'P0002';
  end if;
  if v_claim.status <> 'awaiting_review' then
    raise exception 'That claim has already been decided.' using errcode = '42501';
  end if;
  if v_claim.member_id = v_member then
    raise exception 'You cannot confirm your own claim.' using errcode = '42501';
  end if;

  if p_as = 'branch' then
    if not private.is_family_head() then
      raise exception 'Only the head of a branch may give that confirmation.' using errcode = '42501';
    end if;
  elsif p_as = 'elder' then
    if not private.is_elder() then
      raise exception 'Only an elder may give that confirmation.' using errcode = '42501';
    end if;
  else
    raise exception 'Confirmation must be given as branch or as elder.' using errcode = '22023';
  end if;

  -- A refusal from either side ends it. One person saying "this is not who they
  -- say they are" is enough; requiring a second refusal would mean the family
  -- had to twice repeat an uncomfortable thing.
  if not p_approve then
    update membership_claim
       set status = 'rejected', decided_at = now(), decision_note = p_note
     where id = p_claim_id
     returning status into v_status;
    return v_status;
  end if;

  if p_as = 'branch' then
    update membership_claim set branch_approved_by = v_member, branch_approved_at = now()
     where id = p_claim_id returning * into v_claim;
  else
    update membership_claim set elder_approved_by = v_member, elder_approved_at = now()
     where id = p_claim_id returning * into v_claim;
  end if;

  if v_claim.branch_approved_by is not null and v_claim.elder_approved_by is not null then
    update membership_claim
       set status = 'approved', decided_at = now(), decision_note = p_note
     where id = p_claim_id
     returning status into v_status;

    -- The moment the record opens. Both facts change together and in one
    -- statement: the account is attached to the person, and it becomes verified.
    update member
       set person_id = v_claim.person_id, is_verified = true
     where id = v_claim.member_id;

    return v_status;
  end if;

  return v_claim.status;
end $$;
revoke execute on function claim_review(uuid, text, boolean, text) from public, anon;
grant execute on function claim_review(uuid, text, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security.
--
-- Reads are policy-driven. Writes are not granted at all — every transition
-- goes through the functions above, so the state machine has exactly one
-- implementation and cannot be stepped around by a direct PATCH to the table.
-- ---------------------------------------------------------------------------
alter table membership_claim enable row level security;
alter table claim_question   enable row level security;

create policy claim_read_own on membership_claim for select to authenticated
  using (member_id = auth.uid() or private.is_family_head() or private.is_elder() or private.is_developer());

grant select on membership_claim to authenticated;

-- claim_question is granted to nobody. It holds the answers.
revoke all on claim_question from anon, authenticated;
