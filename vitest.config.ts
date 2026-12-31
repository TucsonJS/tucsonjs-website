import { defineConfig } from 'vitest/config';

// Unit tests sit next to the code they cover. Browser tests are in tests/ and
// run with Playwright.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
});
