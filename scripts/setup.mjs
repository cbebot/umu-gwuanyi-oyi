/**
 * One-command setup.
 *
 *   node scripts/setup.mjs          full setup against the local Supabase stack
 *   node scripts/setup.mjs --no-db  install, build the seed, verify the schema
 *                                   with PGlite only (no Docker required)
 *
 * The schema verification step needs no Docker, no cloud and no network, so a
 * clean clone can prove the whole data foundation even where the local stack
 * cannot start.
 */
import { execSync } from 'node:child_process';

// Every command below is a fixed literal — nothing here interpolates input, so
// there is no injection surface. Keep it that way: if this script ever needs to
// pass a variable to a command, switch that call to execFileSync with an
// argument array rather than building a shell string.
const run = (cmd) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
};

const tryRun = (cmd) => {
  try {
    run(cmd);
    return true;
  } catch {
    return false;
  }
};

const noDb = process.argv.includes('--no-db');

run('pnpm install');
run('pnpm build:seed');

if (noDb) {
  run('pnpm test:schema');
  console.log('\n✅ Setup complete (no database).');
  console.log('   Schema, seed and graph functions verified against PGlite.');
  console.log('   Run without --no-db once Docker and the Supabase CLI are available.');
  process.exit(0);
}

console.log('\n> supabase start   (requires Docker)');
if (!tryRun('supabase start')) {
  console.error('\n⚠️  Could not start the local Supabase stack — is Docker running?');
  console.error('   Falling back to the Docker-free path:\n');
  run('pnpm test:schema');
  console.log('\n✅ Schema verified against PGlite, but the local stack is not up.');
  console.log('   Fix Docker, then re-run `pnpm setup` for auth, storage and realtime.');
  process.exit(0);
}

run('supabase db reset'); // applies all migrations, then supabase/seed.sql
run('pnpm gen:types');
run('pnpm verify:lineage');

console.log('\n✅ Setup complete — local stack is up and seeded. Nothing touched the cloud.');
