import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globals: false,
    testTimeout: 10_000,
    pool: 'forks', // better-sqlite3 native addon needs forked processes
  },
});
