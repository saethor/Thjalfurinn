// Test-only: builds the app with in-memory fakes for every adapter.
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { createFamilyFakes } from '@thjalfurinn/family/testing';
import { createLibraryFakes } from '@thjalfurinn/library/testing';
import { createFakeAwards, createFakeOpenedUpTo, createFakeWeeklyGoals } from '@thjalfurinn/progress/testing';
import { createFakeClock, createSharedFakes } from '@thjalfurinn/shared/testing';
import { createFakeSessionRuns } from '@thjalfurinn/training/testing';
import type { AppAdapters, Auth, Email, ErrorReports, MagicLinkEmail, WebApp } from './adapters.ts';
import { createApp } from './app.ts';
import { createBetterAuthAdapter } from './auth/better-auth.ts';
import { inMemoryAuthDatabase } from './auth/memory.ts';

export type TestApp = {
  /** The typed oRPC client, the same interface the web app calls. Assert through this. */
  client: ContractRouterClient<Contract>;
  /** The fakes behind the seam, for seeding state the contract can't create. */
  fakes: AppAdapters;
  /** Errors the app reported, in order. */
  reported: unknown[];
  /** Emails the app sent, in order. */
  emails: MagicLinkEmail[];
  app: ReturnType<typeof createApp>;
};

export type TestAppOptions = {
  /** The built web app's files, by URL path. */
  webFiles?: Record<string, string>;
  /** ADMIN_EMAIL: the account created with this email is the Admin. */
  adminEmail?: string;
  overrides?: Partial<AppAdapters>;
};

export function createTestApp({
  webFiles = {},
  adminEmail = 'admin@example.com',
  overrides = {},
}: TestAppOptions = {}): TestApp {
  const reported: unknown[] = [];
  const emails: MagicLinkEmail[] = [];
  const fakes: AppAdapters = {
    shared: createSharedFakes(),
    family: createFamilyFakes(),
    library: createLibraryFakes(),
    training: { sessionRuns: createFakeSessionRuns() },
    progress: {
      awards: createFakeAwards(),
      weeklyGoals: createFakeWeeklyGoals(),
      openedUpTo: createFakeOpenedUpTo(),
      clock: createFakeClock(),
    },
    auth: createInMemoryAuth({ adminEmail, email: createListedEmail(emails) }),
    webApp: createInMemoryWebApp(webFiles),
    errorReports: createListedErrorReports(reported),
    ...overrides,
  };
  const app = createApp(fakes);
  const client: ContractRouterClient<Contract> = createORPCClient(
    new RPCLink({ url: 'http://api.test/rpc', fetch: async (request) => await app.fetch(request) }),
  );
  return { client, fakes, reported, emails, app };
}

/** The built web app in memory: each file is text, served as HTML or JavaScript by its extension. */
function createInMemoryWebApp(files: Record<string, string>): WebApp {
  const encoder = new TextEncoder();
  return {
    async file(path) {
      const text = files[path];
      if (text === undefined) return null;
      const contentType = path.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8';
      return { body: encoder.encode(text), contentType, cacheControl: 'no-cache' };
    },
  };
}

function createListedErrorReports(reported: unknown[]): ErrorReports {
  return { report: (error) => reported.push(error) };
}

/** The real Better Auth, on its in-memory database: signing in works as in production. */
function createInMemoryAuth({ adminEmail, email }: { adminEmail: string; email: Email }): Auth {
  return createBetterAuthAdapter({
    database: inMemoryAuthDatabase(),
    secret: 'test-secret-of-at-least-32-characters',
    baseURL: 'http://localhost:4000',
    adminEmail,
    passkeySite: { rpID: 'localhost', origin: 'http://localhost:4000' },
    email,
  });
}

function createListedEmail(sent: MagicLinkEmail[]): Email {
  return {
    sendMagicLink: async (email) => {
      sent.push(email);
    },
  };
}
