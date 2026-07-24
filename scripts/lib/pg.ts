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

/** Single source of truth for how anything in this repo connects to Postgres. */
export function clientConfig(url = dbUrl()): pg.ClientConfig {
  return { connectionString: url, ssl: sslFor(url) };
}

export function makeClient(url = dbUrl()): pg.Client {
  return new pg.Client(clientConfig(url));
}

export async function withClient<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = makeClient();
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

/**
 * Integration tests write fixture rows and delete them again — but the audit
 * log is append-only by design, so the audit entries they generate can never be
 * removed. Against the kindred's real database that would permanently pollute
 * the record of who changed the family's history.
 *
 * So destructive suites refuse to run on a non-local database unless the
 * operator explicitly opts in for that run.
 */
export function assertSafeForDestructiveTests(): void {
  const url = dbUrl();
  if (isLocal(url)) return;
  if (process.env.ALLOW_DESTRUCTIVE_TESTS === '1') return;
  throw new Error(
    'Refusing to run destructive integration tests against a non-local database.\n' +
      `  SUPABASE_DB_URL points at: ${url.replace(/:[^:@/]*@/, ':***@')}\n` +
      'These tests insert and delete fixture rows, and the append-only audit log\n' +
      'keeps a permanent entry for each one. Point SUPABASE_DB_URL at a local or\n' +
      'disposable database, or set ALLOW_DESTRUCTIVE_TESTS=1 to accept the audit\n' +
      'noise on this one.',
  );
}
