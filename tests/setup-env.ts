import { existsSync, readFileSync } from 'node:fs';

/**
 * Load .env.local for the integration suite.
 *
 * The file is git-ignored and holds the database URL and the CA path. Reading it
 * here means a contributor runs `pnpm test:integration` and it works, rather
 * than discovering they had to export three variables first.
 *
 * Anything already in the environment wins, so CI can point the same suite at a
 * different database without editing a file.
 */
const FILE = '.env.local';

if (existsSync(FILE)) {
  for (const line of readFileSync(FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    const [, key, value] = m;
    if (key && value !== undefined && !process.env[key]) process.env[key] = value.trim();
  }
}
