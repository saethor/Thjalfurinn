// Checks how the app is put together. Each context tests its own part of the contract.
import { type AnyContractProcedure, isContractProcedure } from '@orpc/contract';
import { contract } from '@thjalfurinn/contract';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './testing.ts';

const webFiles = {
  '/index.html': '<!doctype html><title>Þjálfurinn</title>',
  '/assets/index-1a2b.js': 'console.log("shell")',
};

describe('api', () => {
  it('reports health', async () => {
    const { app } = createTestApp();

    const response = await app.request('/health');

    expect(await response.json()).toEqual({ ok: true });
  });

  it('serves the web app on a client route, so a reload or a shared link opens the app', async () => {
    const { app } = createTestApp({ webFiles });

    const response = await app.request('/players/new');

    expect([response.status, await response.text()]).toEqual([200, webFiles['/index.html']]);
  });

  it('serves a file of the built web app as itself', async () => {
    const { app } = createTestApp({ webFiles });

    const response = await app.request('/assets/index-1a2b.js');

    expect(await response.text()).toBe(webFiles['/assets/index-1a2b.js']);
  });

  // An old tab asking for last deploy's script must get a 404, never HTML it would run as script.
  it('answers a missing file with 404, not the web app', async () => {
    const { app } = createTestApp({ webFiles });

    const response = await app.request('/assets/index-0000.js');

    expect(response.status).toBe(404);
  });

  // A client calling a procedure this version doesn't have must see a failed call, not a page.
  it.each(['/rpc/family/unknown', '/api/auth/unknown'])(
    'never answers the API path %s with the web app',
    async (path) => {
      const { app } = createTestApp({ webFiles });

      const response = await app.request(path);

      expect(response.status).toBe(404);
    },
  );

  // Nothing is callable signed out (ADR 0016): the web app sends a 401 to sign in.
  it('answers every contract procedure with 401 when nobody is signed in', async () => {
    const { app } = createTestApp();
    const paths = procedurePaths(contract);

    const statuses = await Promise.all(
      paths.map(async (path) => {
        const response = await app.request(`/rpc/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ json: {} }),
        });
        return [path, response.status];
      }),
    );

    expect(statuses).toEqual(paths.map((path) => [path, 401]));
  });

  it('reports an error nobody expected and answers 500', async () => {
    const failure = new Error('The disk is gone.');
    const { app, reported } = createTestApp({
      overrides: {
        webApp: {
          file: async () => {
            throw failure;
          },
        },
      },
    });

    const response = await app.request('/');

    expect([response.status, reported]).toEqual([500, [failure]]);
  });
});

/** The URL path under /rpc of every procedure in a contract, such as `family/players`. */
function procedurePaths(router: object, prefix: string[] = []): string[] {
  return Object.entries(router).flatMap(([key, value]: [string, AnyContractProcedure | object]) =>
    isContractProcedure(value) ? [[...prefix, key].join('/')] : procedurePaths(value, [...prefix, key]),
  );
}
