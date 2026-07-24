import { readFileSync } from 'node:fs';
import pg from 'pg';

export function dbUrl(): string {
  return process.env.SUPABASE_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
}

function isLocal(url: string): boolean {
  return /@(localhost|127\.0\.0\.1)[:/]/.test(url);
}

/**
 * TLS policy.
 *
 * The kindred's record travels over this connection, so certificate
 * verification stays ON for any non-local host. Supabase publishes a CA
 * certificate; point SUPABASE_CA_CERT at it (see README) and the chain is
 * verified in full.
 *
 * Without a CA file we still encrypt and still verify against Node's built-in
 * root store. We never silently downgrade to `rejectUnauthorized: false` —
 * that would encrypt the traffic while accepting any attacker's certificate,
 * which is the illusion of security rather than security.
 */
function sslFor(url: string): pg.ClientConfig['ssl'] {
  if (isLocal(url)) return undefined; // local stack speaks plaintext on loopback
  const caPath = process.env.SUPABASE_CA_CERT;
  if (caPath) return { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true };
  return { rejectUnauthorized: true };
}

export async function withClient<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const url = dbUrl();
  const c = new pg.Client({ connectionString: url, ssl: sslFor(url) });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}
