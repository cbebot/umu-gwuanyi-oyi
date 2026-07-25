import { defineConfig } from 'vitest/config';

// The integration suite: needs a real Supabase database via SUPABASE_DB_URL.
// The PGlite schema suite has its own config and runs with no infrastructure.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/**/*.pglite.test.ts', '**/node_modules/**'],
    setupFiles: ['tests/setup-env.ts'],
    hookTimeout: 30000,
    testTimeout: 30000,
  },
});
