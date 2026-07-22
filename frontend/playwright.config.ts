import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for Axiom E2E tests.
 *
 * The frontend dev server (port 5000) and backend (port 8000) are expected to
 * already be running via the configured Replit workflows before running tests.
 *
 * Run all E2E tests:
 *   npx playwright test
 *
 * Run against the real Gemini API (pre-demo smoke test):
 *   RUN_LIVE_E2E=true npx playwright test
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 0,
  workers: 1,        // sequential — one browser instance shares the real DB
  reporter: 'list',

  use: {
    baseURL: 'http://localhost:5000',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'off',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Use the Nix-installed system Chromium so we don't need Playwright's
        // bundled binary (which requires glibc system libs not in this env).
        launchOptions: {
          executablePath: '/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium',
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      },
    },
  ],
})
