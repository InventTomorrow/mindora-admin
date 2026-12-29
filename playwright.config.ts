import { defineConfig } from '@playwright/test';

const PORT = 3001;

/**
 * Runs against the mock backend. Uses the Chrome already on the machine, so there is no browser to
 * download. A dev server that is already running is reused, so tests make their own records instead
 * of relying on untouched sample data.
 */
export default defineConfig({
  testDir: 'e2e',
  // One dev server with one in-memory store
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : 'chrome',
    viewport: { width: 1280, height: 900 },
    screenshot: 'only-on-failure',
    actionTimeout: 10_000
  },
  webServer: {
    command: 'bun run dev',
    url: `http://localhost:${PORT}/auth/sign-in`,
    env: { ADMIN_API_MODE: 'mock' },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
