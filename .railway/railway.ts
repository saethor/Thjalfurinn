// Railway's infrastructure as code (ADR 0014: everything in EU West, Amsterdam). Railway doesn't
// read this file when it deploys: apply a change with `railway config plan`, then
// `railway config apply`. Code reaches the `api` service through CI's `railway up --ci` on `main`.
// A resource left out of this file is deleted on apply, so every service the project has is here.
import { defineRailway, postgres, project, service } from 'railway/iac';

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
    // DNS-only (grey cloud) CNAME in Cloudflare; the API listens on PORT, set to 4000 on Railway.
    domains: [{ domain: 'thjalfurinn.saethor.is', port: 4000 }],
  });

  // The weekly encrypted backup cron (ADR 0014). Its command and schedule arrive with its ticket.
  const backup = service('backup', { replicas: { [amsterdam]: 1 } });

  return project('thjalfurinn', { resources: [database, api, backup] });
});
