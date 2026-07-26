/**
 * The complete access surface of the database, pinned.
 *
 * This file exists because of a bug that a green test suite did not catch. A
 * hosted Supabase project carries
 *
 *   alter default privileges in schema public grant all on tables to anon,
 *   authenticated, service_role;
 *
 * so every table created in public is handed insert, select, update, delete,
 * TRUNCATE, references and trigger the instant it exists. Plain Postgres does
 * nothing of the kind, so the PGlite harness was quietly more locked-down than
 * production and a test asserting "this table grants nothing to anon" passed
 * while the live table carried the lot.
 *
 * Row-level security was holding — but truncate is exempt from row-level
 * security, so `anon` held an unfiltered TRUNCATE on the family's record.
 *
 * The lesson is in tests/pglite/harness.ts, which now reproduces the default
 * privileges. This file is the assertion that goes with it: rather than testing
 * one table at a time and hoping somebody remembers the next one, it states the
 * entire matrix and fails on anything not in it. A new table with no thought
 * given to its grants breaks this test by existing.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createTestDb, type TestDb } from './pglite/harness';

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb({ seed: false });
}, 120_000);

afterAll(async () => {
  await db?.close();
});

/** Every privilege each API role is permitted to hold, table by table. */
const EXPECTED: Record<string, { anon: string[]; authenticated: string[] }> = {
  person: {
    anon: ['SELECT'],
    authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
  },
  branch: {
    anon: ['SELECT'],
    authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
  },
  community_setting: {
    anon: ['SELECT'],
    authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
  },
  person_title: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
  marital_union: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
  house: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
  parent_child: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
  member: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },
  question_answer: { anon: [], authenticated: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'] },

  // Read-only for everyone. Written by the SECURITY DEFINER audit trigger, and
  // the append-only rules in 0004 refuse edits from anybody at all.
  audit_log: { anon: [], authenticated: ['SELECT'] },

  // Read-only. Every transition goes through the functions in 0013.
  membership_claim: { anon: [], authenticated: ['SELECT'] },

  // The challenge answers. Nobody.
  claim_question: { anon: [], authenticated: [] },

  // This repository's bookkeeping, not the family's record.
  schema_migrations: { anon: [], authenticated: [] },
};

async function grantsFor(table: string, role: string): Promise<string[]> {
  const rows = await db.query<{ privilege_type: string }>(
    `select distinct privilege_type from information_schema.role_table_grants
      where table_schema = 'public' and table_name = $1 and grantee = $2`,
    [table, role],
  );
  return rows.map((r) => r.privilege_type).sort();
}

describe('the access surface', () => {
  it('has no table that this file does not account for', async () => {
    // The guard that makes the rest of this file trustworthy. Without it, a new
    // table simply would not be checked.
    const rows = await db.query<{ table_name: string }>(
      `select table_name from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE'`,
    );
    const unaccounted = rows.map((r) => r.table_name).filter((t) => !(t in EXPECTED));
    expect(unaccounted).toEqual([]);
  });

  for (const [table, want] of Object.entries(EXPECTED)) {
    it(`grants anon exactly ${want.anon.join('+') || 'nothing'} on ${table}`, async () => {
      expect(await grantsFor(table, 'anon')).toEqual([...want.anon].sort());
    });

    it(`grants authenticated exactly ${want.authenticated.join('+') || 'nothing'} on ${table}`, async () => {
      expect(await grantsFor(table, 'authenticated')).toEqual([...want.authenticated].sort());
    });
  }

  it('grants TRUNCATE to no API role on any table', async () => {
    // Called out on its own because it is the one privilege row-level security
    // does not filter. Everything else in this file is defence in depth; this
    // is the load-bearing assertion.
    const rows = await db.query<{ table_name: string; grantee: string }>(
      `select table_name, grantee from information_schema.role_table_grants
        where table_schema = 'public'
          and grantee in ('anon','authenticated')
          and privilege_type = 'TRUNCATE'`,
    );
    expect(rows).toEqual([]);
  });

  it('grants neither REFERENCES nor TRIGGER to any API role', async () => {
    const rows = await db.query<{ table_name: string; privilege_type: string }>(
      `select table_name, privilege_type from information_schema.role_table_grants
        where table_schema = 'public'
          and grantee in ('anon','authenticated')
          and privilege_type in ('REFERENCES','TRIGGER')`,
    );
    expect(rows).toEqual([]);
  });

  it('leaves every table with row-level security enabled', async () => {
    const rows = await db.query<{ relname: string }>(
      `select c.relname from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(rows.map((r) => r.relname)).toEqual([]);
  });
});
