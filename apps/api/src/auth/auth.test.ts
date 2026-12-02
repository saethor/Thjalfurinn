// Signing in by magic link, through the app's own /api/auth endpoints (Better Auth on its
// in-memory database, emails caught in a list).
import { describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from '../testing.ts';

const adminEmail = 'owner@example.com';

async function askForLink(app: TestApp['app'], email: string, ip = '203.0.113.1'): Promise<Response> {
  return await app.request('http://localhost:4000/api/auth/sign-in/magic-link', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': ip },
    body: JSON.stringify({ email, callbackURL: '/' }),
  });
}

/** Asks for a link for `email`, opens the one emailed, and returns the session cookie it set. */
async function signIn({ app, emails }: TestApp, email: string): Promise<string> {
  await askForLink(app, email);
  const link = emails.findLast((sent) => sent.to === email)?.link;
  if (link === undefined) throw new Error(`No link was emailed to ${email}.`);
  const opened = await app.request(link);
  return opened.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

async function signedInAs(testApp: TestApp, cookie: string) {
  return await testApp.fakes.auth.signedInFor(new Request('http://localhost:4000/rpc', { headers: { cookie } }));
}

describe('signing in by magic link', () => {
  it('signs a new Parent up and in when they open the emailed link', async () => {
    const testApp = createTestApp({ adminEmail });

    const cookie = await signIn(testApp, 'anna@example.com');

    expect(await signedInAs(testApp, cookie)).toEqual({
      parent: expect.any(String),
      device: expect.any(String),
      activePlayer: null,
      isAdmin: false,
    });
  });

  it('makes the account with the admin email the Admin', async () => {
    const testApp = createTestApp({ adminEmail });

    const cookie = await signIn(testApp, adminEmail);

    expect((await signedInAs(testApp, cookie))?.isAdmin).toBe(true);
  });

  it('signs nobody in without a session', async () => {
    const testApp = createTestApp({ adminEmail });

    expect(await signedInAs(testApp, '')).toBeNull();
  });
});

// The form can't be used to flood an inbox or burn the email quota (ADR 0010).
describe('asking for magic links', () => {
  it('refuses a fourth link for one email within ten minutes, from any address', async () => {
    const { app, emails } = createTestApp({ adminEmail });
    for (const ip of ['203.0.113.1', '203.0.113.2', '203.0.113.3']) await askForLink(app, 'anna@example.com', ip);

    const fourth = await askForLink(app, 'anna@example.com', '203.0.113.4');

    expect([fourth.status, emails.length]).toEqual([429, 3]);
  });

  it('refuses an eleventh link from one address within ten minutes, for any email', async () => {
    const { app, emails } = createTestApp({ adminEmail });
    for (let n = 1; n <= 10; n++) await askForLink(app, `parent-${n}@example.com`);

    const eleventh = await askForLink(app, 'parent-11@example.com');

    expect([eleventh.status, emails.length]).toEqual([429, 10]);
  });
});

// A passkey is how a Parent signs in without their email and leaves Player Mode (ADR 0011), so the
// device must check it is the Parent holding it, not just that the device is unlocked.
describe('adding a passkey', () => {
  it('asks the device for a passkey it can sign in with and that checks who is holding it', async () => {
    const testApp = createTestApp({ adminEmail });
    const cookie = await signIn(testApp, 'anna@example.com');

    const offered = await testApp.app.request('http://localhost:4000/api/auth/passkey/generate-register-options', {
      headers: { cookie },
    });

    const { authenticatorSelection } = (await offered.json()) as { authenticatorSelection: unknown };
    expect(authenticatorSelection).toMatchObject({
      residentKey: 'required',
      userVerification: 'required',
    });
  });
});

// The way out when a tablet is stuck (ADR 0011): sign it out from another device.
describe('signing out another device', () => {
  it('signs the other device out at once', async () => {
    const testApp = createTestApp({ adminEmail });
    const phone = await signIn(testApp, 'anna@example.com');
    const tablet = await signIn(testApp, 'anna@example.com');
    const tabletToken = await sessionToken(testApp, tablet);

    await testApp.app.request('http://localhost:4000/api/auth/revoke-session', {
      method: 'POST',
      headers: { cookie: phone, 'content-type': 'application/json' },
      body: JSON.stringify({ token: tabletToken }),
    });

    expect([await signedInAs(testApp, tablet), await signedInAs(testApp, phone)]).toEqual([
      null,
      expect.objectContaining({ activePlayer: null }),
    ]);
  });
});

/** The session token a device's cookie stands for, as the list of signed-in devices shows it. */
async function sessionToken({ app }: TestApp, cookie: string): Promise<string> {
  const response = await app.request('http://localhost:4000/api/auth/get-session', { headers: { cookie } });
  const { session } = (await response.json()) as { session: { token: string } };
  return session.token;
}
