/**
 * Reconcile the two migration ledgers.
 *
 * This database has been migrated by two different tools, and each keeps its
 * own record:
 *
 *   supabase_migrations.schema_migrations  — Supabase's own, written by the CLI
 *                                            and by the management API. Holds
 *                                            timestamp versions.
 *   public.schema_migrations               — scripts/migrate.ts's, keyed by
 *                                            filename with a content checksum.
 *
 * The first has every migration through 0012. The second is empty, because the
 * live database was migrated through the management API rather than through
 * scripts/migrate.ts. The consequence is dangerous rather than untidy: the repo
 * runner reads its own empty ledger, concludes that nothing has been applied,
 * and offers to run 0001 against a database that already has every object in
 * it.
 *
 * This marks as applied only those files whose objects are demonstrably present
 * — it verifies each one against the catalogue rather than taking the file list
 * on trust. Anything it cannot prove is left pending for the runner to apply
 * normally.
 *
 *   pnpm tsx scripts/reconcile-ledger.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { withClient } from './lib/pg';

const DIR = 'supabase/migrations';
const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

/**
 * One object per migration that proves it ran. Deliberately a hand-written map
 * rather than anything parsed out of the SQL: the point is an independent
 * check, and a parser would just be agreeing with the same file it is meant to
 * be verifying.
 */
const PROOF: Record<string, { sql: string }> = {
  '0001_extensions_and_enums.sql': { sql: `select 1 from pg_type where typname = 'member_role'` },
  '0002_person_branch.sql': { sql: `select 1 from pg_class where relname = 'person'` },
  '0003_unions_houses_edges.sql': { sql: `select 1 from pg_class where relname = 'parent_child'` },
  '0004_member_and_audit.sql': { sql: `select 1 from pg_class where relname = 'audit_log'` },
  '0005_name_search.sql': { sql: `select 1 from pg_class where relname = 'person_name_search_trgm'` },
  '0006_generations.sql': { sql: `select 1 from pg_proc where proname = 'recompute_generations'` },
  '0007_graph_functions.sql': { sql: `select 1 from pg_proc where proname = 'relationship_path'` },
  '0008_rls.sql': { sql: `select 1 from pg_policies where policyname = 'person_read_public'` },
  '0009_answers_and_settings.sql': { sql: `select 1 from pg_class where relname = 'question_answer'` },
  '0010_function_privileges.sql': { sql: `select 1 from pg_proc where proname = 'is_verified'` },
  '0011_harden_schema_exposure.sql': {
    sql: `select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'private' and p.proname = 'is_elder'`,
  },
  '0012_member_on_signup.sql': { sql: `select 1 from pg_proc where proname = 'handle_new_auth_user'` },
  '0013_membership_claims.sql': { sql: `select 1 from pg_class where relname = 'membership_claim'` },
};

await withClient(async (c) => {
  await c.query(`
    create table if not exists schema_migrations (
      filename text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    )`);

  const already = new Set(
    (await c.query('select filename from schema_migrations')).rows.map(
      (r: { filename: string }) => r.filename,
    ),
  );

  const files = readdirSync(DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const f of files) {
    if (already.has(f)) {
      console.log(`  already recorded  ${f}`);
      continue;
    }
    const proof = PROOF[f];
    if (!proof) {
      console.log(`  NO PROOF DEFINED  ${f}  (left pending)`);
      continue;
    }
    const present = (await c.query(proof.sql)).rowCount ?? 0;
    if (present > 0) {
      await c.query(
        `insert into schema_migrations(filename, checksum) values ($1, $2)
         on conflict (filename) do nothing`,
        [f, sha(readFileSync(join(DIR, f), 'utf8'))],
      );
      console.log(`  marked applied    ${f}`);
    } else {
      console.log(`  genuinely pending ${f}`);
    }
  }
});
