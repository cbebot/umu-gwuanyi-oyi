import { defineConfig } from 'vitest/config';

// Pure unit tests for the web app — no DOM, no server needed.
export default defineConfig({
  test: { environment: 'node', include: ['app/**/*.test.ts'], root: __dirname },
});
