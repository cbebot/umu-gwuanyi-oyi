/**
 * Forward-only migration runner.
 *
 * `supabase db reset` is the canonical path against the local stack, but it
 * needs Docker. This applies the very same files in filename order to any
 * Postgres reachable via SUPABASE_DB_URL, recording what it has applied so a
 * re-run is a no-op. No schema is ever created by clicking in a dashboard.
 *
 *   pnpm migrate           apply pending migrations
 *   pnpm migrate --status  list applied / pending and exit
 */
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { withClient } from './lib/pg';

const DIR = 'supabase/migrations';
const statusOnly = process.argv.includes('--status');

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

await withClient(async (c) => {
  await c.query(`
    create table if not exists schema_migrations (
      filename text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    )`);

  const applied = new Map<string, string>(
    (await c.query('select filename, checksum from schema_migrations')).rows.map(
      (r: { filename: string; checksum: string }) => [r.filename, r.checksum],
    ),
  );

  const pending: string[] = [];
  for (const f of files) {
    const body = readFileSync(join(DIR, f), 'utf8');
    const sum = sha(body);
    const prev = applied.get(f);
    if (prev === undefined) {
      pending.push(f);
    } else if (prev !== sum) {
      // Migrations are forward-only. Editing one that has already run means the
      // database and the repo have silently diverged.
      throw new Error(
        `${f} has changed since it was applied (${prev} -> ${sum}). ` +
          `Migrations are forward-only: add a new migration instead of editing this one.`,
      );
    }
  }

  if (statusOnly) {
    for (const f of files) console.log(`${applied.has(f) ? 'applied' : 'PENDING'}  ${f}`);
    return;
  }

  if (pending.length === 0) {
    console.log(`Nothing to apply — ${files.length} migration(s) already present.`);
    return;
  }

  for (const f of pending) {
    const body = readFileSync(join(DIR, f), 'utf8');
    process.stdout.write(`applying ${f} ... `);
    // Each migration runs in its own transaction: a failure rolls that file
    // back cleanly rather than leaving a half-built schema.
    await c.query('begin');
    try {
      await c.query(body);
      await c.query('insert into schema_migrations(filename, checksum) values ($1,$2)', [
        f,
        sha(body),
      ]);
      await c.query('commit');
      console.log('ok');
    } catch (e) {
      await c.query('rollback');
      console.log('FAILED');
      throw e;
    }
  }
  console.log(`Applied ${pending.length} migration(s).`);
});
