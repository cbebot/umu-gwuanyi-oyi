/**
 * The claim flow, executed against a real Postgres.
 *
 * The tests that matter most here are the ones asserting a FAILURE. A claim
 * flow that works when everybody behaves is not worth much; what protects the
 * kindred's record is that it refuses when somebody does not.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb, type TestDb } from './pglite/harness';

let db: TestDb;

/**
 * Sign in as a given member id, the way Supabase's JWT claim does.
 *
 * Session-scoped (`false`) rather than transaction-scoped. tests/rls-behaviour
 * uses the transaction form because it wraps each read in begin/rollback; these
 * tests deliberately let their writes persist across statements, so a local
 * setting would evaporate between claim_begin and claim_submit.
 *
 * Signed-out is '{}' and never the empty string: auth.uid() in the harness
 * casts the claim to jsonb, and ''::jsonb raises rather than yielding null.
 */
async function actAs(id: string | null) {
  await db.exec(
    id === null
      ? `select set_config('request.jwt.claims', '{}', false)`
      : `select set_config('request.jwt.claims', '{"sub":"${id}"}', false)`,
  );
}

/** A member row, created directly — sign-up is Supabase Auth's job, not ours. */
async function makeMember(role: string, verified = true): Promise<string> {
  const row = await db.one<{ id: string }>(
    `insert into member(role, is_verified) values ($1, $2) returning id`,
    [role, verified],
  );
  return row.id;
}

beforeAll(async () => {
  db = await createTestDb();
}, 120_000);

afterAll(async () => {
  await db?.close();
});

describe('the schema', () => {
  it('never grants the answers table to an API role', async () => {
    // The single most important assertion in this file. correct_index sits in
    // claim_question; if any API role can select from it, the challenge is
    // decorative. RLS cannot save this — it hides rows, not columns.
    const n = await db.count(
      `select count(*)::int as n from information_schema.role_table_grants
        where table_name = 'claim_question' and grantee in ('anon','authenticated')`,
    );
    expect(n).toBe(0);
  });

  it('does not grant write on membership_claim to anyone', async () => {
    // Every transition goes through a function. A direct UPDATE would let a
    // claimant set their own status to 'approved'.
    const n = await db.count(
      `select count(*)::int as n from information_schema.role_table_grants
        where table_name = 'membership_claim'
          and grantee in ('anon','authenticated')
          and privilege_type in ('INSERT','UPDATE','DELETE')`,
    );
    expect(n).toBe(0);
  });

  it('refuses a claim approved by one person wearing both hats', async () => {
    const m = await makeMember('member', false);
    const p = await db.one<{ id: string }>(`select id from person limit 1`);
    const elder = await makeMember('elder');
    await expect(
      db.query(
        `insert into membership_claim(member_id, person_id, status, branch_approved_by, elder_approved_by)
         values ($1, $2, 'approved', $3, $3)`,
        [m, p.id, elder],
      ),
    ).rejects.toThrow(/claim_two_distinct_approvers/);
  });

  it('refuses a claimant who approves themselves', async () => {
    const m = await makeMember('elder');
    const p = await db.one<{ id: string }>(`select id from person limit 1`);
    await expect(
      db.query(
        `insert into membership_claim(member_id, person_id, status, elder_approved_by)
         values ($1, $2, 'awaiting_review', $1)`,
        [m, p.id],
      ),
    ).rejects.toThrow(/claim_no_self_approval/);
  });

  it('refuses two approved claims on the same person', async () => {
    const a = await makeMember('member', false);
    const b = await makeMember('member', false);
    const p = await db.one<{ id: string }>(
      `select id from person where generation_number = 4 limit 1`,
    );
    await db.query(
      `insert into membership_claim(member_id, person_id, status) values ($1, $2, 'approved')`,
      [a, p.id],
    );
    await expect(
      db.query(
        `insert into membership_claim(member_id, person_id, status) values ($1, $2, 'approved')`,
        [b, p.id],
      ),
    ).rejects.toThrow(/claim_one_approved_per_person/);
  });
});

describe('finding yourself', () => {
  it('will not search on fewer than three characters', async () => {
    const m = await makeMember('member', false);
    await actAs(m);
    const rows = await db.query(`select * from claim_search('ug')`);
    expect(rows).toHaveLength(0);
  });

  it('returns nothing at all to a caller who is not signed in', async () => {
    await actAs(null);
    const rows = await db.query(`select * from claim_search('onah')`);
    expect(rows).toHaveLength(0);
  });

  it('shows an unverified member the father and generation, and nothing more', async () => {
    const m = await makeMember('member', false);
    await actAs(m);
    const rows = await db.query<Record<string, unknown>>(`select * from claim_search('onah')`);
    const first = rows[0];
    expect(first).toBeDefined();
    // The projection IS the security boundary — assert its exact shape, so that
    // adding a column later has to break a test rather than leak quietly.
    expect(Object.keys(first ?? {}).sort()).toEqual(
      ['display_name', 'father_name', 'generation', 'person_id'].sort(),
    );
  });

  it('never returns more than ten people', async () => {
    const m = await makeMember('member', false);
    await actAs(m);
    const rows = await db.query(`select * from claim_search('a')`);
    expect(rows.length).toBeLessThanOrEqual(10);
  });
});

describe('the challenge', () => {
  it('does not hand the claimant the answers', async () => {
    const m = await makeMember('member', false);
    await actAs(m);
    const target = await db.one<{ id: string }>(
      `select p.id from person p
        join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null and pc.father_id is not null
        limit 1`,
    );
    const claim = await db.one<{ claim_begin: string }>(`select claim_begin($1, 'test') as claim_begin`, [
      target.id,
    ]);
    const qs = await db.query<Record<string, unknown>>(`select * from claim_questions($1)`, [
      claim.claim_begin,
    ]);
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) {
      expect(Object.keys(q).sort()).toEqual(['options', 'question_number', 'prompt'].sort());
      expect(JSON.stringify(q)).not.toMatch(/correct/i);
    }
  });

  it('never lets the claimant’s own name give away the answer', async () => {
    // The regression this exists for: in this record a display name IS the male
    // line — "Ugwu Onah Nwa Ezugwu Nwa Aroke" means Ugwu, son of Onah, son of
    // Ezugwu, son of Aroke. An earlier build asked for the paternal grandfather
    // and offered his name against decoys from other houses, so the answer was
    // the only option whose words appeared in the claimant's own name, printed
    // on the same screen. It could be solved by a stranger.
    //
    // The property, stated exactly: the correct answer must never be the ONLY
    // option that appears inside the claimant's display name. Reading
    // correct_index straight from the table is deliberate — the test is allowed
    // to know what the claimant may not.
    const people = await db.query<{ id: string; display_name: string }>(
      `select p.id, p.display_name from person p
        join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null and pc.father_id is not null
        limit 25`,
    );

    const leaks: string[] = [];
    for (const p of people) {
      const m = await makeMember('member', false);
      await actAs(m);
      const claim = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [p.id]);
      const qs = await db.query<{
        kind: string;
        options: string[];
        correct_index: number;
      }>(`select kind, options, correct_index from claim_question where claim_id = $1`, [claim.c]);

      const name = p.display_name.toLowerCase();
      for (const q of qs) {
        const inName = q.options.map((o) => name.includes(o.toLowerCase()));
        const answerIsInName = inName[q.correct_index - 1];
        if (answerIsInName && inName.filter(Boolean).length === 1) {
          leaks.push(`${p.display_name} — ${q.kind}: "${q.options[q.correct_index - 1]}"`);
        }
      }
    }
    expect(leaks).toEqual([]);
  }, 120_000);

  it('will not show one member another member’s questions', async () => {
    const mine = await makeMember('member', false);
    const theirs = await makeMember('member', false);
    const target = await db.one<{ id: string }>(
      `select p.id from person p join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null limit 1 offset 3`,
    );
    await actAs(mine);
    const claim = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [target.id]);
    await actAs(theirs);
    const qs = await db.query(`select * from claim_questions($1)`, [claim.c]);
    expect(qs).toHaveLength(0);
  });

  it('sends the claim for review even when every answer is wrong', async () => {
    // The humane case, pinned by a test so a later refactor cannot quietly turn
    // the challenge into a gate. An old member who remembers nothing still
    // reaches the elders.
    const m = await makeMember('member', false);
    await actAs(m);
    const target = await db.one<{ id: string }>(
      `select p.id from person p join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null limit 1 offset 7`,
    );
    const claim = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [target.id]);
    const res = await db.one<{ score: number; total: number }>(
      `select * from claim_submit($1, array[9,9,9])`,
      [claim.c],
    );
    expect(res.score).toBe(0);
    const st = await db.one<{ status: string }>(`select status from membership_claim where id = $1`, [
      claim.c,
    ]);
    expect(st.status).toBe('awaiting_review');
  });
});

describe('the two approvals', () => {
  async function claimAwaitingReview() {
    const m = await makeMember('member', false);
    await actAs(m);
    const target = await db.one<{ id: string }>(
      `select p.id from person p join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null and not exists (
          select 1 from membership_claim c where c.person_id = p.id
        ) limit 1`,
    );
    const claim = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [target.id]);
    await db.query(`select * from claim_submit($1, array[1,1,1])`, [claim.c]);
    return { member: m, claim: claim.c, person: target.id };
  }

  it('does not attach the account on one approval alone', async () => {
    const { member, claim } = await claimAwaitingReview();
    const elder = await makeMember('elder');
    await actAs(elder);
    await db.query(`select claim_review($1, 'elder', true, null)`, [claim]);

    const row = await db.one<{ status: string }>(`select status from membership_claim where id=$1`, [
      claim,
    ]);
    expect(row.status).toBe('awaiting_review');
    const mem = await db.one<{ person_id: string | null; is_verified: boolean }>(
      `select person_id, is_verified from member where id=$1`,
      [member],
    );
    expect(mem.person_id).toBeNull();
    expect(mem.is_verified).toBe(false);
  });

  it('attaches the account and verifies it when both approvals are in', async () => {
    const { member, claim, person } = await claimAwaitingReview();
    const head = await makeMember('family_head');
    const elder = await makeMember('elder');

    await actAs(head);
    await db.query(`select claim_review($1, 'branch', true, null)`, [claim]);
    await actAs(elder);
    await db.query(`select claim_review($1, 'elder', true, 'known to me')`, [claim]);

    const row = await db.one<{ status: string }>(`select status from membership_claim where id=$1`, [
      claim,
    ]);
    expect(row.status).toBe('approved');
    const mem = await db.one<{ person_id: string; is_verified: boolean }>(
      `select person_id, is_verified from member where id=$1`,
      [member],
    );
    expect(mem.person_id).toBe(person);
    expect(mem.is_verified).toBe(true);
  });

  it('refuses an ordinary member trying to confirm anybody', async () => {
    const { claim } = await claimAwaitingReview();
    const nobody = await makeMember('member');
    await actAs(nobody);
    await expect(db.query(`select claim_review($1, 'elder', true, null)`, [claim])).rejects.toThrow(
      /Only an elder/,
    );
  });

  it('refuses a claimant confirming their own claim, even if they are an elder', async () => {
    const m = await makeMember('elder');
    await actAs(m);
    const target = await db.one<{ id: string }>(
      `select p.id from person p join parent_child pc on pc.child_id = p.id
        where pc.house_id is not null and not exists (
          select 1 from membership_claim c where c.person_id = p.id
        ) limit 1`,
    );
    const claim = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [target.id]);
    await db.query(`select * from claim_submit($1, array[1,1,1])`, [claim.c]);
    await expect(
      db.query(`select claim_review($1, 'elder', true, null)`, [claim.c]),
    ).rejects.toThrow(/cannot confirm your own/);
  });

  it('lets one refusal end the claim', async () => {
    const { claim } = await claimAwaitingReview();
    const elder = await makeMember('elder');
    await actAs(elder);
    await db.query(`select claim_review($1, 'elder', false, 'not known to this branch')`, [claim]);
    const row = await db.one<{ status: string }>(`select status from membership_claim where id=$1`, [
      claim,
    ]);
    expect(row.status).toBe('rejected');
  });

  it('refuses a second decision on a settled claim', async () => {
    const { claim } = await claimAwaitingReview();
    const e1 = await makeMember('elder');
    const e2 = await makeMember('elder');
    await actAs(e1);
    await db.query(`select claim_review($1, 'elder', false, null)`, [claim]);
    await actAs(e2);
    await expect(db.query(`select claim_review($1, 'elder', true, null)`, [claim])).rejects.toThrow(
      /already been decided/,
    );
  });
});

describe('claiming twice', () => {
  it('refuses a member already attached to someone', async () => {
    const m = await makeMember('member');
    const p = await db.one<{ id: string }>(`select id from person limit 1 offset 20`);
    await db.query(`update member set person_id = $2 where id = $1`, [m, p.id]);
    await actAs(m);
    const other = await db.one<{ id: string }>(`select id from person limit 1 offset 21`);
    await expect(db.query(`select claim_begin($1, null)`, [other.id])).rejects.toThrow(
      /already attached/,
    );
  });

  it('withdraws an earlier attempt rather than colliding with it', async () => {
    const m = await makeMember('member', false);
    await actAs(m);
    const a = await db.one<{ id: string }>(`select id from person limit 1 offset 30`);
    const b = await db.one<{ id: string }>(`select id from person limit 1 offset 31`);
    const first = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [a.id]);
    const second = await db.one<{ c: string }>(`select claim_begin($1, null) as c`, [b.id]);
    expect(second.c).not.toBe(first.c);
    const old = await db.one<{ status: string }>(`select status from membership_claim where id=$1`, [
      first.c,
    ]);
    expect(old.status).toBe('withdrawn');
  });

  it('refuses a claim on a person already confirmed to somebody else', async () => {
    const taken = await db.one<{ person_id: string }>(
      `select person_id from membership_claim where status = 'approved' limit 1`,
    );
    const m = await makeMember('member', false);
    await actAs(m);
    await expect(db.query(`select claim_begin($1, null)`, [taken.person_id])).rejects.toThrow(
      /already been confirmed/,
    );
  });
});
