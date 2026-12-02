import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { outboxDir } from './support.ts';

// `pnpm test:e2e`: the end-to-end flows (docs/TESTING_STANDARDS.md) in Chromium, against the real
// API serving the built web app (`pnpm build` first; turbo does it), on the tests' own database
// (TEST_DATABASE_URL), migrated and synced with the built-in content as a deploy would.
const rootEnv = new URL('../../.env', import.meta.url);
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error('TEST_DATABASE_URL is not set (see .env.example).');

// The port the API serves the flows on. Another checkout running the flows at the same time sets
// its own E2E_PORT, which also gives it a database of its own.
const port = Number(process.env.E2E_PORT ?? 4173);

// The flows' own database, next to the test database on the same server, made afresh each run.
const e2eDatabaseUrl = new URL(testDatabaseUrl);
e2eDatabaseUrl.pathname = `${e2eDatabaseUrl.pathname}_e2e${port === 4173 ? '' : `_${port}`}`;

const baseURL = `http://localhost:${port}`;

const api = fileURLToPath(new URL('../api/src', import.meta.url));
const freshDatabase = fileURLToPath(new URL('./fresh-database.ts', import.meta.url));

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node ${freshDatabase} && node ${api}/migrate.ts && node ${api}/sync-content.ts && node ${api}/main.ts`,
    url: `${baseURL}/health`,
    reuseExistingServer: false,
    stdout: 'pipe',
    env: {
      PORT: String(port),
      TEST_DATABASE_URL: testDatabaseUrl,
      E2E_DATABASE_URL: e2eDatabaseUrl.href,
      DATABASE_URL: e2eDatabaseUrl.href,
      SENTRY_DSN: 'off',
      BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? 'e2e-only-secret-of-at-least-32-characters',
      BETTER_AUTH_URL: baseURL,
      PASSKEY_RP_ID: 'localhost',
      PASSKEY_ORIGIN: baseURL,
      ADMIN_EMAIL: 'admin@example.com',
      RESEND_API_KEY: 'off',
      EMAIL_OUTBOX_DIR: outboxDir,
      R2_PUBLIC_BASE_URL: 'https://animations.thjalfurinn.saethor.is',
      // No R2 token in the flows: the content sync doesn't check the animation keys.
      R2_ACCESS_KEY_ID: 'off',
    },
  },
});
