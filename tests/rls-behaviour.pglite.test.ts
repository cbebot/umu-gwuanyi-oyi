import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb, type TestDb } from './pglite/harness';

// Proves the RLS policies BEHAVE, not merely that they are enabled.
//
// The schema tests run as the table owner, who bypasses RLS entirely — so they
// can confirm `rowsecurity = true` and still tell us nothing about whether a
// stranger actually gets zero rows. These switch to the anon and authenticated
// roles the way Supabase does, and read.

let db: TestDb;

// Fixture ids, created below as the owner.
let elderMember: string;
let verifiedMember: string;
let unverifiedMember: string;
let livingPerson: string;
let founderPerson: string;

beforeAll(async () => {
  db = await createTestDb({ seed: false });

  // No grants here on purpose: migration 0008 must grant the API roles their
  // own reach. If it does not, these tests fail with "permission denied" rather
  // than passing for the wrong reason.
  const ins = async (sql: string) => (await db.one<{ id: string }>(sql)).id;
  elderMember = await ins(`insert into member(role,is_verified) values ('elder',true) returning id`);
  verifiedMember = await ins(
    `insert into member(role,is_verified) values ('member',true) returning id`,
  );
  unverifiedMember = await ins(
    `insert into member(role,is_verified) values ('member',false) returning id`,
  );
  founderPerson = await ins(
    `insert into person(display_name,given_names,is_founder,life_status,generation_number)
     values ('Areji Amoke','Areji',true,'late',1) returning id`,
  );
  livingPerson = await ins(
    `insert into person(display_name,given_names,life_status,generation_number)
     values ('A Living Child','Living','living',7) returning id`,
  );
  await db.exec(
    `insert into marital_union(husband_id, wife_display_name) values ('${founderPerson}','A Wife')`,
  );
}, 120_000);

afterAll(async () => {
  if (db) await db.close();
});

/** Read as a Supabase API role, with an optional signed-in member. */
async function asRole<T>(
  role: 'anon' | 'authenticated',
  memberId: string | null,
  sql: string,
): Promise<T[]> {
  await db.exec('begin');
  try {
    if (memberId) {
      await db.exec(
        `select set_config('request.jwt.claims', '${JSON.stringify({ sub: memberId })}', true)`,
      );
    }
    await db.exec(`set local role ${role}`);
    return await db.query<T>(sql);
  } finally {
    await db.exec('rollback');
  }
}

describe('RLS actually behaves', () => {
  it('a signed-in member can read their own member row without recursing', async () => {
    // The member_read policy calls is_elder(), which itself reads `member`.
    // If those helpers are SECURITY INVOKER, that re-enters the very policy
    // being evaluated and Postgres aborts with infinite recursion.
    const rows = await asRole<{ id: string }>(
      'authenticated',
      verifiedMember,
      `select id from member`,
    );
    expect(rows.map((r) => r.id)).toEqual([verifiedMember]);
  });

  it('an unauthenticated visitor sees the founder but not a living person', async () => {
    const rows = await asRole<{ display_name: string }>(
      'anon',
      null,
      `select display_name from person order by display_name`,
    );
    const names = rows.map((r) => r.display_name);
    expect(names).toContain('Areji Amoke');
    expect(names).not.toContain('A Living Child');
  });

  it('a verified member sees the living person', async () => {
    const rows = await asRole<{ id: string }>(
      'authenticated',
      verifiedMember,
      `select id from person where id = '${livingPerson}'`,
    );
    expect(rows).toHaveLength(1);
  });

  it('an unverified account gets ZERO union rows from the database', async () => {
    const rows = await asRole('authenticated', unverifiedMember, `select * from marital_union`);
    expect(rows).toHaveLength(0);
  });

  it('an unauthenticated visitor gets NO union data from the database', async () => {
    // The security property is that no row reaches anon. Two mechanisms satisfy
    // it: the table grant refuses the read outright, or RLS returns zero rows.
    // anon holds no grant on marital_union, so it is refused at the door — a
    // stronger outcome than an empty result, and asserted as such.
    let rows: unknown[] | null = null;
    let denied = false;
    try {
      rows = await asRole('anon', null, `select * from marital_union`);
    } catch (e) {
      denied = /permission denied/i.test((e as Error).message);
      if (!denied) throw e;
    }
    expect(denied || rows?.length === 0).toBe(true);
  });

  it('an elder can read the unions', async () => {
    const rows = await asRole('authenticated', elderMember, `select * from marital_union`);
    expect(rows.length).toBeGreaterThan(0);
  });

  it('an unverified account cannot see other members', async () => {
    const rows = await asRole<{ id: string }>(
      'authenticated',
      unverifiedMember,
      `select id from member`,
    );
    expect(rows.map((r) => r.id)).toEqual([unverifiedMember]);
  });
});
