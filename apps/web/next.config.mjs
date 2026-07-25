import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Load the repo-root .env.local.
 *
 * Next only reads .env.local from the app directory, but this is a monorepo and
 * the database URL, keys and CA path are shared with the scripts and the test
 * suites. Duplicating the file into apps/web would mean two places to update
 * and one of them going stale — with credentials, that is exactly the drift you
 * do not want. So the root file stays the single source and is read here.
 *
 * Anything already in the environment wins, so a deployment sets its own values
 * in the usual way and this never overrides them.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const envFile = join(root, '.env.local');

if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (!process.env[key]) process.env[key] = value.trim();
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Next inlines NEXT_PUBLIC_* from its own env loading, so the two the browser
  // needs are passed through explicitly after the read above.
  //
  // Only the ANON key is ever exposed here. The service-role key bypasses RLS
  // entirely and must never reach the browser — it is not referenced anywhere
  // in this app.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  outputFileTracingRoot: root,
};

export default nextConfig;
