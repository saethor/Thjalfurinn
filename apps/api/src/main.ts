import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createFamilyAdapters } from '@thjalfurinn/family';
import { createLibraryAdapters } from '@thjalfurinn/library';
import { createProgressAdapters } from '@thjalfurinn/progress';
import { createSharedAdapters } from '@thjalfurinn/shared';
import { createTrainingAdapters } from '@thjalfurinn/training';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createApp } from './app.ts';
import { createBetterAuthAdapter } from './auth/better-auth.ts';
import * as authSchema from './auth/schema.ts';
import { createOutboxEmail } from './email/outbox.ts';
import { createResendEmail } from './email/resend.ts';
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
  betterAuthSecret: required('BETTER_AUTH_SECRET'),
  // The origin Parents sign in on, which magic links point to.
  betterAuthUrl: required('BETTER_AUTH_URL'),
  adminEmail: required('ADMIN_EMAIL'),
  // Where passkeys work: the site's domain, and the web app's origin (localhost in development).
  passkeySite: { rpID: required('PASSKEY_RP_ID'), origin: required('PASSKEY_ORIGIN') },
  // A key in production; `off` in local development and the end-to-end flows, where magic links
  // are written to EMAIL_OUTBOX_DIR and the log instead of sent.
  email:
    required('RESEND_API_KEY') === 'off'
      ? { outboxDir: required('EMAIL_OUTBOX_DIR') }
      : { resendApiKey: required('RESEND_API_KEY'), from: required('EMAIL_FROM') },
  // The public animations bucket's origin, which Exercises' `.riv` URLs are built on.
  animationsBaseUrl: required('R2_PUBLIC_BASE_URL'),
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

const email =
  'outboxDir' in env.email
    ? createOutboxEmail(env.email.outboxDir)
    : createResendEmail({ apiKey: env.email.resendApiKey, from: env.email.from });

const app = createApp({
  shared: createSharedAdapters({ db }),
  family: createFamilyAdapters({ db }),
  library: createLibraryAdapters({ db, animationsBaseUrl: env.animationsBaseUrl }),
  training: createTrainingAdapters({ db }),
  progress: createProgressAdapters({ db }),
  auth: createBetterAuthAdapter({
    database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    adminEmail: env.adminEmail,
    passkeySite: env.passkeySite,
    email,
  }),
  webApp: createBuiltWebApp(webDist),
  errorReports,
});

serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`api listening on http://localhost:${info.port}`);
});
