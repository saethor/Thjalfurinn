// Test-only: builds the app with in-memory fakes for every adapter.
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { createFamilyFakes } from '@thjalfurinn/family/testing';
import { createLibraryFakes } from '@thjalfurinn/library/testing';
import { createProgressFakes } from '@thjalfurinn/progress/testing';
import { createSharedFakes } from '@thjalfurinn/shared/testing';
import { createTrainingFakes } from '@thjalfurinn/training/testing';
import type { AppAdapters, ErrorReports, WebApp } from './adapters.ts';
import { createApp } from './app.ts';

export type TestApp = {
  /** The typed oRPC client, the same interface the web app calls. Assert through this. */
  client: ContractRouterClient<Contract>;
  /** The fakes behind the seam, for seeding state the contract can't create. */
  fakes: AppAdapters;
  /** Errors the app reported, in order. */
  reported: unknown[];
  app: ReturnType<typeof createApp>;
};

export type TestAppOptions = {
  /** The built web app's files, by URL path. */
  webFiles?: Record<string, string>;
  overrides?: Partial<AppAdapters>;
};

export function createTestApp({ webFiles = {}, overrides = {} }: TestAppOptions = {}): TestApp {
  const reported: unknown[] = [];
  const fakes: AppAdapters = {
    shared: createSharedFakes(),
    family: createFamilyFakes(),
    library: createLibraryFakes(),
    training: createTrainingFakes(),
    progress: createProgressFakes(),
    webApp: createInMemoryWebApp(webFiles),
    errorReports: createListedErrorReports(reported),
    ...overrides,
  };
  const app = createApp(fakes);
  const client: ContractRouterClient<Contract> = createORPCClient(
    new RPCLink({ url: 'http://api.test/rpc', fetch: async (request) => await app.fetch(request) }),
  );
  return { client, fakes, reported, app };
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
