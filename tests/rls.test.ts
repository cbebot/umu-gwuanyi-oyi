import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type pg from 'pg';
import {
  asRole,
  seedFixture,
  dropFixture,
  makeClient,
  assertSafeForDestructiveTests,
  type Fixture,
} from './helpers/pg';

// The most important security tests in the project. Each asserts that the
// DATABASE returns nothing to a non-eligible caller — never that the interface
// hid something.

let owner: pg.Client;
let ids: Fixture;

beforeAll(async () => {
  assertSafeForDestructiveTests();
  owner = makeClient();
  await owner.connect();
  // Committed so the separate connections below can see it.
  ids = await seedFixture(owner);
});

afterAll(async () => {
  if (owner) {
    if (ids) await dropFixture(owner, ids).catch(() => {});
    await owner.end();
  }
});

describe('RLS boundary', () => {
  it('an unauthenticated visitor sees the founder but NOT a living person', async () => {
    let founderVisible = 0;
    let livingVisible = 0;
    await asRole('anon', null, async (c) => {
      founderVisible = (
        await c.query('select count(*)::int n from person where id=$1', [ids.founder])
      ).rows[0].n;
      livingVisible = (
        await c.query('select count(*)::int n from person where id=$1', [ids.living])
      ).rows[0].n;
    });
    expect(founderVisible).toBe(1);
    expect(livingVisible).toBe(0);
  });

  it('a verified member sees the living person', async () => {
    let livingVisible = 0;
    await asRole('authenticated', ids.ver, async (c) => {
      livingVisible = (
        await c.query('select count(*)::int n from person where id=$1', [ids.living])
      ).rows[0].n;
    });
    expect(livingVisible).toBe(1);
  });

  it('an unverified account gets ZERO union, house and parentage rows', async () => {
    let unions = -1;
    let houses = -1;
    let edges = -1;
    await asRole('authenticated', ids.unver, async (c) => {
      unions = (await c.query('select count(*)::int n from marital_union')).rows[0].n;
      houses = (await c.query('select count(*)::int n from house')).rows[0].n;
      edges = (await c.query('select count(*)::int n from parent_child')).rows[0].n;
    });
    expect(unions).toBe(0);
    expect(houses).toBe(0);
    expect(edges).toBe(0);
  });

  it('an unauthenticated visitor gets zero rows from every restricted table', async () => {
    const counts: Record<string, number> = {};
    await asRole('anon', null, async (c) => {
      for (const t of ['marital_union', 'house', 'parent_child', 'person_title', 'audit_log']) {
        counts[t] = (await c.query(`select count(*)::int n from ${t}`)).rows[0].n;
      }
    });
    expect(counts).toEqual({
      marital_union: 0,
      house: 0,
      parent_child: 0,
      person_title: 0,
      audit_log: 0,
    });
  });

  it('an unverified account cannot write to the lineage', async () => {
    let refused = false;
    await asRole('authenticated', ids.unver, async (c) => {
      try {
        await c.query(
          `insert into person(display_name, given_names) values ('Impostor','Impostor')`,
        );
      } catch {
        refused = true;
      }
    });
    expect(refused).toBe(true);
  });

  it('the audit log is append-only even for the table owner', async () => {
    const before = (await owner.query(`select count(*)::int n from audit_log`)).rows[0].n;
    expect(before).toBeGreaterThan(0); // the fixture inserts were audited
    await owner.query(`update audit_log set action='HACKED'`);
    await owner.query(`delete from audit_log`);
    const hacked = (await owner.query(`select count(*)::int n from audit_log where action='HACKED'`))
      .rows[0].n;
    const after = (await owner.query(`select count(*)::int n from audit_log`)).rows[0].n;
    expect(hacked).toBe(0);
    expect(after).toBe(before);
  });
});
