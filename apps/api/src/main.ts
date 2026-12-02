import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createFamilyAdapters } from '@thjalfurinn/family';
import { createLibraryAdapters } from '@thjalfurinn/library';
import { createProgressAdapters } from '@thjalfurinn/progress';
import { createSharedAdapters } from '@thjalfurinn/shared';
import { createTrainingAdapters } from '@thjalfurinn/training';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createApp } from './app.ts';
import { required } from './env.ts';
import { createLoggedErrorReports, createSentryErrorReports } from './error-reports.ts';
import { createBuiltWebApp } from './web-app.ts';

// The only code that reads the environment and opens connections (CODING_STANDARDS.md). Every
// variable is read here, before anything starts, so a missing one stops the process by name.
const env = {
  port: Number(required('PORT')),
  databaseUrl: required('DATABASE_URL'),
  // A DSN in production; `off` in local development, where errors go to the log.
  sentryDsn: required('SENTRY_DSN'),
  // Railway sets this to the environment's name (`production`).
  environment: process.env.RAILWAY_ENVIRONMENT_NAME ?? 'development',
};

// apps/web's build output (`pnpm build`), next to this app in the repo.
const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));

const errorReports =
  env.sentryDsn === 'off'
    ? createLoggedErrorReports()
    : createSentryErrorReports({ dsn: env.sentryDsn, environment: env.environment });

const db = drizzle({ client: new Pool({ connectionString: env.databaseUrl }) });

const app = createApp({
  shared: createSharedAdapters({ db }),
  family: createFamilyAdapters({ db }),
  library: createLibraryAdapters({ db }),
  training: createTrainingAdapters({ db }),
  progress: createProgressAdapters({ db }),
  webApp: createBuiltWebApp(webDist),
  errorReports,
});

serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`api listening on http://localhost:${info.port}`);
});
