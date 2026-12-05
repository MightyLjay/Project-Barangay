import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Each test file starts its own in-memory Postgres (PGlite) and runs the migrations.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
