// Railway's infrastructure as code (ADR 0014: everything in EU West, Amsterdam). Railway doesn't
// read this file when it deploys: apply a change with `railway config plan`, then
// `railway config apply`. Code reaches the `api` service through CI's `railway up --ci` on `main`.
// A resource left out of this file is deleted on apply, so every service the project has is here.
import { defineRailway, postgres, preserve, project, service } from 'railway/iac';

const amsterdam = 'europe-west4-drams3a';

export default defineRailway(() => {
  const database = postgres('Postgres', { region: amsterdam });

  const api = service('api', {
    replicas: { [amsterdam]: 1 },
    // After Railpack installs the workspace: builds apps/web into apps/web/dist, which the API
    // serves. VITE_SENTRY_DSN is read here, at build time.
    build: 'pnpm build',
    // Every context's migrations, then the built-in content sync (ADR 0015), before the new
    // version takes traffic. If either fails, the running version stays. Migrations are
    // expand/contract, so the old version keeps working.
    preDeploy: 'node apps/api/src/migrate.ts && node apps/api/src/sync-content.ts',
    // Node runs the TypeScript directly; there is no API build step.
    start: 'node apps/api/src/main.ts',
    // The new version takes traffic only once this answers.
    healthcheck: '/health',
    healthcheckTimeout: 60,
    deploy: { restartPolicyType: 'ON_FAILURE', restartPolicyMaxRetries: 10 },
    // DNS-only (grey cloud) CNAME in Cloudflare; the API listens on PORT.
    domains: [{ domain: 'thjalfurinn.saethor.is', port: 4000 }],
    // Every variable main.ts, migrate.ts and sync-content.ts read, plus VITE_SENTRY_DSN for the
    // build. Secrets and per-environment values are set by scripts/provision.sh or by hand, and
    // preserve() keeps them through an apply. A new variable in env.ts must be added here too, or
    // `railway config plan` refuses to run.
    variables: {
      DATABASE_URL: database.env.DATABASE_URL,
      PORT: '4000',
      ADMIN_EMAIL: preserve(),
      BETTER_AUTH_SECRET: preserve(),
      BETTER_AUTH_URL: preserve(),
      PASSKEY_ORIGIN: preserve(),
      PASSKEY_RP_ID: preserve(),
      EMAIL_FROM: preserve(),
      RESEND_API_KEY: preserve(),
      SENTRY_DSN: preserve(),
      VITE_SENTRY_DSN: preserve(),
      R2_ACCOUNT_ID: preserve(),
      R2_ACCESS_KEY_ID: preserve(),
      R2_SECRET_ACCESS_KEY: preserve(),
      R2_ANIMATIONS_BUCKET: preserve(),
      R2_PUBLIC_BASE_URL: preserve(),
    },
  });

  // The weekly encrypted backup (ADR 0014): pg_dump over the private network, encrypted with the
  // owner's public `age` key, uploaded to the private EU backups bucket in R2. Mondays 02:00 UTC.
  // CI uploads ops/backup alone (`railway up ops/backup --path-as-root`), so its Dockerfile is at
  // the root of what Railway builds.
  const backup = service('backup', {
    replicas: { [amsterdam]: 1 },
    build: { builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
    // Set by scripts/provision.sh; preserve() keeps them through an apply. Only the public key.
    variables: {
      DATABASE_URL: database.env.DATABASE_URL,
      BACKUP_AGE_PUBLIC_KEY: preserve(),
      R2_ACCOUNT_ID: preserve(),
      BACKUP_R2_BUCKET: preserve(),
      BACKUP_R2_ACCESS_KEY_ID: preserve(),
      BACKUP_R2_SECRET_ACCESS_KEY: preserve(),
    },
    deploy: { cronSchedule: '0 2 * * 1', restartPolicyType: 'NEVER' },
  });

  // Daily: deletes expired sign-in sessions and magic-link tokens (ADR 0017). Same code as the
  // API, run once and exiting. 03:00 UTC.
  const authCleanup = service('auth-cleanup', {
    replicas: { [amsterdam]: 1 },
    // Railpack installs the workspace; Node runs the TypeScript directly, so nothing to build.
    build: 'true',
    start: 'node apps/api/src/clean-up-sign-ins.ts',
    variables: { DATABASE_URL: database.env.DATABASE_URL },
    deploy: { cronSchedule: '0 3 * * *', restartPolicyType: 'NEVER' },
  });

  return project('thjalfurinn', { resources: [database, api, backup, authCleanup] });
});
