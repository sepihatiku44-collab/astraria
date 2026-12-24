import { defineConfig } from 'vitest/config';

/** Tests with a real database and Auth server. Run "npm run db:start" first. It needs Docker. */
export default defineConfig({
  test: { include: ['tests/db/**/*.test.ts'], testTimeout: 30_000, hookTimeout: 30_000 },
});
