import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 4013);
const isCI = !!process.env.CI;

/**
 * Browser E2E tests of the CAPS web app. The Vite dev server runs with `APP_ENV_LEVEL=e2e` (`config/.env.e2e`): fake
 * identity providers on `*.e2e.test` and fake API keys. Every CAPS API, CMS and IdP call is answered by `page.route`
 * (see `e2e/fixtures.ts`), any other outgoing request is aborted, so the suite runs offline.
 */
export default defineConfig({
  testDir: './e2e/specs',
  testMatch: '**/*.e2e.ts',
  outputDir: './e2e-results/artifacts',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [
    [isCI ? 'line' : 'list'],
    ['html', { outputFolder: './e2e-results/report', open: 'never' }],
    ['junit', { outputFile: './e2e-results/junit.xml' }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    // A failure on CI is retried once: the retry records the trace. Locally, keep the trace of any failure.
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: isCI ? 'retain-on-failure' : 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    env: {
      APP_ENV_LEVEL: 'e2e',
      // `NODE_ENV=test` drops the self-signed HTTPS plugin of `vite.config.ts`: plain http on localhost.
      NODE_ENV: 'test',
      HOST: 'localhost',
    },
  },
});
