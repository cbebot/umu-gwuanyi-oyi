import { defineConfig } from 'vitest/config';

// Pure unit tests for the import pipeline. These need no database, so they are
// kept out of tests/vitest.config.ts (which is the DB-backed integration suite).
export default defineConfig({
  test: { environment: 'node', include: ['scripts/**/*.test.ts'] },
});
