import { defineConfig } from 'vitest/config';

// Schema verification against a real Postgres (PGlite, WASM) — needs no Docker,
// no cloud and no network, so it belongs in the default `pnpm test`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.pglite.test.ts'],
    hookTimeout: 180_000,
    testTimeout: 60_000,
  },
});
