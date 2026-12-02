// Player Mode on a real Better Auth session (in memory): the audiences' middleware and the
// allow-list on Better Auth's own endpoints (ADR 0004, ADR 0011, ADR 0016).
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from '../testing.ts';

const auth = 'http://localhost:4000/api/auth';

/** Asks for a link for `email`, opens the one emailed, and returns the session cookie it set. */
async function signIn({ app, emails }: TestApp, email: string): Promise<string> {
  await app.request(`${auth}/sign-in/magic-link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.1' },
    body: JSON.stringify({ email, callbackURL: '/' }),
  });
  const link = emails.findLast((sent) => sent.to === email)?.link;
  if (link === undefined) throw new Error(`No link was emailed to ${email}.`);
  const opened = await app.request(link);
  return opened.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

/** The contract as the device holding `cookie` calls it. */
function clientFor({ app }: TestApp, cookie: string): ContractRouterClient<Contract> {
  return createORPCClient(
    new RPCLink({
      url: 'http://localhost:4000/rpc',
      headers: { cookie },
      fetch: async (request) => await app.fetch(request),
    }),
  );
}

/**
 * A tablet the Parent signed in on, in Player Mode for their Player Sara. The Parent is the Admin,
 * so nothing but Player Mode closes the Admin endpoints.
 */
async function tabletInPlayerMode() {
  const testApp = createTestApp({ adminEmail: 'anna@example.com' });
  const cookie = await signIn(testApp, 'anna@example.com');
  const tablet = clientFor(testApp, cookie);
  const sara = await tablet.family.createPlayer({ name: 'Sara', number: 7, pin: '1234', consent: true });
  await tablet.family.enterPlayerMode({ playerId: sara.id, pin: '1234' });
  return { testApp, cookie, tablet, sara };
}

async function post(testApp: TestApp, cookie: string, path: string, body: unknown = {}) {
  return await testApp.app.request(`${auth}${path}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', origin: 'http://localhost:4000' },
    body: JSON.stringify(body),
  });
}

async function get(testApp: TestApp, cookie: string, path: string) {
  return await testApp.app.request(`${auth}${path}`, { headers: { cookie } });
}

describe('Player Mode on a signed-in device', () => {
  it('holds the Player on the session, across requests', async () => {
    const { tablet, sara } = await tabletInPlayerMode();

    expect(await tablet.family.device()).toMatchObject({ mode: 'player', player: sara });
  });

  it('closes Parent procedures on that device', async () => {
    const { tablet } = await tabletInPlayerMode();

    await expect(
      tablet.family.createPlayer({ name: 'Jón', number: 9, pin: '5678', consent: true }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it("leaves the Parent's other devices as they were", async () => {
    const { testApp } = await tabletInPlayerMode();
    const phone = clientFor(testApp, await signIn(testApp, 'anna@example.com'));

    expect(await phone.family.device()).toMatchObject({ mode: 'parent', isAdmin: true });
  });
});

// While a device is in Player Mode only reading the session and the two sign-in exits are open.
describe("Better Auth's endpoints in Player Mode", () => {
  it.each([
    ['signing out', (testApp: TestApp, cookie: string) => post(testApp, cookie, '/sign-out')],
    [
      'changing the account',
      (testApp: TestApp, cookie: string) => post(testApp, cookie, '/update-user', { name: 'S' }),
    ],
    ['the Admin endpoints', (testApp: TestApp, cookie: string) => get(testApp, cookie, '/admin/list-users')],
    [
      'changing the session',
      (testApp: TestApp, cookie: string) => post(testApp, cookie, '/update-session', { activePlayerId: null }),
    ],
    ['listing the signed-in devices', (testApp: TestApp, cookie: string) => get(testApp, cookie, '/list-sessions')],
    ['listing passkeys', (testApp: TestApp, cookie: string) => get(testApp, cookie, '/passkey/list-user-passkeys')],
  ])('refuses %s', async (_, call) => {
    const { testApp, cookie, tablet } = await tabletInPlayerMode();

    const response = await call(testApp, cookie);

    expect([response.status, (await tablet.family.device()).mode]).toEqual([403, 'player']);
  });

  it('still reads the session', async () => {
    const { testApp, cookie } = await tabletInPlayerMode();

    const response = await get(testApp, cookie, '/get-session');

    expect(response.status).toBe(200);
  });

  it('still lets a Parent ask for a sign-in link, the way out', async () => {
    const { testApp, cookie } = await tabletInPlayerMode();

    const response = await post(testApp, cookie, '/sign-in/magic-link', {
      email: 'anna@example.com',
      callbackURL: '/',
    });

    expect(response.status).toBe(200);
  });
});

it('never lets a client put its own session into Player Mode', async () => {
  const testApp = createTestApp();
  const cookie = await signIn(testApp, 'anna@example.com');
  const phone = clientFor(testApp, cookie);
  const sara = await phone.family.createPlayer({ name: 'Sara', number: 7, pin: '1234', consent: true });

  await post(testApp, cookie, '/update-session', { activePlayerId: sara.id });

  expect(await phone.family.device()).toMatchObject({ mode: 'parent', isAdmin: false });
});
