// Test-only: the real app for the adapter tests, built exactly as main.ts builds it, against a
// migrated database the test passes in. The adapter suite's counterpart of createTestApp.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { createFamilyAdapters } from '@thjalfurinn/family';
import { createLibraryAdapters } from '@thjalfurinn/library';
import { createProgressAdapters } from '@thjalfurinn/progress';
import { createSharedAdapters } from '@thjalfurinn/shared';
import { createTrainingAdapters } from '@thjalfurinn/training';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';
import type { AppAdapters, MagicLinkEmail } from './adapters.ts';
import { createApp } from './app.ts';
import { createBetterAuthAdapter } from './auth/better-auth.ts';
import * as authSchema from './auth/schema.ts';
import { createLoggedErrorReports } from './error-reports.ts';
import { createBuiltWebApp } from './web-app.ts';

export type RealApp = {
  adapters: AppAdapters;
  app: ReturnType<typeof createApp>;
  /** The typed oRPC client over the real app. */
  client: ContractRouterClient<Contract>;
  /** Emails the app sent, in order. */
  emails: MagicLinkEmail[];
};

/** The account created with this email is the Admin. */
export const realAppAdminEmail = 'owner@example.com';

/** Builds the real app on `databaseUrl`. Its connection pool closes, and its empty web build is removed, after the file's tests. */
export function createRealApp(databaseUrl: string): RealApp {
  const pool = new Pool({ connectionString: databaseUrl });
  afterAll(async () => await pool.end());
  const webDist = mkdtempSync(join(tmpdir(), 'thjalfurinn-web-'));
  afterAll(() => rmSync(webDist, { recursive: true, force: true }));

  const db = drizzle({ client: pool });
  const emails: MagicLinkEmail[] = [];
  const adapters: AppAdapters = {
    shared: createSharedAdapters({ db }),
    family: createFamilyAdapters({ db }),
    library: createLibraryAdapters({
      db,
      animationsBaseUrl: 'https://animations.example',
      animationFiles: 'unchecked',
    }),
    training: createTrainingAdapters({ db }),
    progress: createProgressAdapters({ db }),
    auth: createBetterAuthAdapter({
      database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
      secret: 'adapter-test-secret-of-at-least-32-characters',
      baseURL: 'http://localhost:4000',
      adminEmail: realAppAdminEmail,
      passkeySite: { rpID: 'localhost', origin: 'http://localhost:4000' },
      email: {
        sendMagicLink: async (email) => {
          emails.push(email);
        },
      },
    }),
    webApp: createBuiltWebApp(webDist),
    errorReports: createLoggedErrorReports(),
  };
  const app = createApp(adapters);
  const client: ContractRouterClient<Contract> = createORPCClient(
    new RPCLink({ url: 'http://localhost:4000/rpc', fetch: async (request) => await app.fetch(request) }),
  );
  return { adapters, app, client, emails };
}
