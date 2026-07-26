/**
 * A real Postgres, with no Docker and no cloud.
 *
 * PGlite is Postgres compiled to WebAssembly. It runs the project's actual
 * migrations and actual seed, so the schema, the constraints, the generation
 * computation and the recursive graph functions are all executed rather than
 * assumed. This is what makes `pnpm test` a genuine verification on a machine
 * where the local Supabase stack cannot start.
 *
 * What it does NOT replace: Supabase's own auth and role plumbing. `auth.uid()`
 * and the anon/authenticated roles are shimmed below to match Supabase's
 * behaviour, but the authoritative RLS proof is tests/rls.test.ts run against a
 * real Supabase database.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const MIGRATIONS = 'supabase/migrations';
const SEED = 'supabase/seed.sql';

/** Mirrors the pieces of a Supabase database that our migrations depend on. */
const SUPABASE_SHIM = `
  create schema if not exists auth;
  create or replace function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
  $$;
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
    -- Supabase also has service_role, which bypasses RLS. Creating it here is
    -- not decoration: migration 0010 grants to it, and a shim that omits a role
    -- the real database has will fail a migration that would have succeeded.
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
  end $$;
  -- Supabase grants the API roles access to the auth helpers; without this,
  -- every policy calling auth.uid() fails with "permission denied for schema
  -- auth" and RLS tests would pass for entirely the wrong reason.
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;

  -- Supabase's auth.users, reduced to the columns this schema actually touches.
  -- Migration 0012 hangs a trigger on it, so the table has to exist here or a
  -- rebuild from zero fails on a migration the real database accepted.
  create table if not exists auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    phone text,
    created_at timestamptz not null default now()
  );

  -- ---------------------------------------------------------------------------
  -- Supabase's DEFAULT PRIVILEGES. Do not remove these.
  --
  -- A hosted Supabase project carries, on schema public:
  --
  --   alter default privileges in schema public
  --     grant all on tables to postgres, anon, authenticated, service_role;
  --
  -- (verified against the live project: the ACL on pg_default_acl reads
  -- anon=arwdDxtm, authenticated=arwdDxtm — every one of insert, select,
  -- update, delete, truncate, references and trigger.)
  --
  -- So on the real database EVERY table created in public is handed full CRUD
  -- to anonymous and authenticated traffic the moment it exists, and a
  -- migration must explicitly REVOKE to take it back. Plain Postgres does no
  -- such thing.
  --
  -- Without this block the harness is more permissive-looking than production
  -- in a way that hides bugs rather than causing them: a test asserting "this
  -- table grants nothing to anon" passes here and is false in production. That
  -- is exactly what happened to membership_claim in 0013 — the PGlite suite
  -- went green while the live table carried six write grants it should never
  -- have had.
  --
  -- The rule this encodes: a shim must reproduce what the real database GIVES
  -- AWAY, not merely what it provides.
  -- ---------------------------------------------------------------------------
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export interface TestDb {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T>;
  count(sql: string, params?: unknown[]): Promise<number>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

export async function createTestDb({ seed = true }: { seed?: boolean } = {}): Promise<TestDb> {
  const pg = await PGlite.create({ extensions: { pg_trgm, unaccent, pgcrypto } });

  await pg.exec(`
    create extension if not exists pgcrypto;
    create extension if not exists pg_trgm;
    create extension if not exists unaccent;
  `);
  await pg.exec(SUPABASE_SHIM);

  for (const f of migrationFiles()) {
    try {
      await pg.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
    } catch (e) {
      throw new Error(`migration ${f} failed: ${(e as Error).message}`);
    }
  }

  if (seed) {
    try {
      await pg.exec(readFileSync(SEED, 'utf8'));
    } catch (e) {
      throw new Error(
        `seed failed: ${(e as Error).message}\n` +
          'Run `pnpm build:seed` if supabase/seed.sql is stale.',
      );
    }
  }

  return {
    async query<T>(sql: string, params?: unknown[]) {
      return (await pg.query<T>(sql, params as never)).rows;
    },
    async one<T>(sql: string, params?: unknown[]) {
      const rows = (await pg.query<T>(sql, params as never)).rows;
      if (rows.length !== 1) throw new Error(`expected exactly 1 row, got ${rows.length}`);
      return rows[0] as T;
    },
    async count(sql: string, params?: unknown[]) {
      const rows = (await pg.query<{ n: number }>(sql, params as never)).rows;
      return Number(rows[0]?.n ?? 0);
    },
    exec: (sql: string) => pg.exec(sql).then(() => undefined),
    close: () => pg.close(),
  };
}
