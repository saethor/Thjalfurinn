// Leaving Player Mode (ADR 0011): a passkey sign-in by the same Parent, or a magic link emailed to
// them. Both run on real Better Auth (in memory); passkeys come from a software authenticator.
import { createHash, generateKeyPairSync, type KeyObject, randomBytes, sign } from 'node:crypto';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import { describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from '../testing.ts';

const site = 'http://localhost:4000';
const auth = `${site}/api/auth`;

describe('leaving Player Mode with a passkey', () => {
  it("gives the device a fresh Parent session when it's the Parent's own passkey", async () => {
    const { testApp, tablet, tabletPasskey } = await tabletInPlayerMode();

    const left = await signInWithPasskey(testApp, tablet.cookie, tabletPasskey);

    expect([
      left.status,
      await deviceOf(testApp, left.cookie),
      await deviceOf(testApp, tablet.cookie).catch(() => 'signed out'),
    ]).toMatchObject([200, { mode: 'parent', isAdmin: false }, 'signed out']);
  });

  it("refuses another Parent's passkey and keeps the device in Player Mode", async () => {
    const { testApp, tablet } = await tabletInPlayerMode();
    const bjorn = await signIn(testApp, 'bjorn@example.com');
    const bjornsPasskey = await addPasskey(testApp, bjorn);

    const refused = await signInWithPasskey(testApp, tablet.cookie, bjornsPasskey);

    expect([refused.status, (await deviceOf(testApp, tablet.cookie)).mode]).toEqual([403, 'player']);
  });
});

describe('leaving Player Mode with an emailed link', () => {
  it("refuses to email anyone else's address from a device in Player Mode", async () => {
    const { testApp, tablet } = await tabletInPlayerMode();
    const sentBefore = testApp.emails.length;

    const refused = await askForLink(testApp, tablet.cookie, 'child@example.com');

    expect([refused.status, testApp.emails.length]).toEqual([403, sentBefore]);
  });

  it('ends Player Mode on the device that opens it, with a fresh Parent session', async () => {
    const { testApp, tablet } = await tabletInPlayerMode();
    await askForLink(testApp, tablet.cookie, 'anna@example.com');

    const opened = await testApp.app.request(linkTo(testApp, 'anna@example.com'), {
      headers: { cookie: tablet.cookie },
    });
    const fresh = cookiesSetBy(opened);

    expect([
      await deviceOf(testApp, fresh),
      await deviceOf(testApp, tablet.cookie).catch(() => 'signed out'),
    ]).toMatchObject([{ mode: 'parent', isAdmin: false }, 'signed out']);
  });
});

/** A tablet Anna signed in on and added a passkey to, now in Player Mode for her Player Sara. */
async function tabletInPlayerMode() {
  const testApp = createTestApp({ adminEmail: 'owner@example.com' });
  const cookie = await signIn(testApp, 'anna@example.com');
  const tabletPasskey = await addPasskey(testApp, cookie);
  const client = clientFor(testApp, cookie);
  const sara = await client.family.createPlayer({ name: 'Sara', number: 7, pin: '1234', consent: true });
  await client.family.enterPlayerMode({ playerId: sara.id, pin: '1234' });
  return { testApp, tablet: { cookie, client }, tabletPasskey };
}

async function deviceOf(testApp: TestApp, cookie: string) {
  return await clientFor(testApp, cookie).family.device();
}

async function askForLink(testApp: TestApp, cookie: string, email: string) {
  return await testApp.app.request(`${auth}/sign-in/magic-link`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', origin: site, 'x-real-ip': '203.0.113.1' },
    body: JSON.stringify({ email, callbackURL: '/' }),
  });
}

function linkTo({ emails }: TestApp, email: string): string {
  const link = emails.findLast((sent) => sent.to === email)?.link;
  if (link === undefined) throw new Error(`No link was emailed to ${email}.`);
  return link;
}

/** Asks for a link for `email`, opens the one emailed, and returns the session cookie it set. */
async function signIn(testApp: TestApp, email: string): Promise<string> {
  await askForLink(testApp, '', email);
  return cookiesSetBy(await testApp.app.request(linkTo(testApp, email)));
}

function cookiesSetBy(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .filter((cookie) => !cookie?.endsWith('='))
    .join('; ');
}

/** The contract as the device holding `cookie` calls it. */
function clientFor({ app }: TestApp, cookie: string): ContractRouterClient<Contract> {
  return createORPCClient(
    new RPCLink({ url: `${site}/rpc`, headers: { cookie }, fetch: async (request) => await app.fetch(request) }),
  );
}

// A software authenticator: an ES256 key pair, attestation "none", user present and verified.

type Passkey = { id: Buffer; privateKey: KeyObject; owner: string };

/** Registers a new passkey for the Parent signed in with `cookie`. */
async function addPasskey(testApp: TestApp, cookie: string): Promise<Passkey> {
  const offered = await testApp.app.request(`${auth}/passkey/generate-register-options`, { headers: { cookie } });
  const options = (await offered.json()) as { challenge: string; user: { id: string } };
  const challengeCookie = cookiesSetBy(offered);
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  const id = randomBytes(16);
  const coseKey = cbor(
    new Map<number, Cbor>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x ?? '', 'base64url')],
      [-3, Buffer.from(jwk.y ?? '', 'base64url')],
    ]),
  );
  const credentialLength = Buffer.alloc(2);
  credentialLength.writeUInt16BE(id.length);
  const authData = Buffer.concat([
    rpIdHash(),
    Buffer.from([0x45]),
    Buffer.alloc(4),
    Buffer.alloc(16),
    credentialLength,
    id,
    coseKey,
  ]);
  const response = {
    id: id.toString('base64url'),
    rawId: id.toString('base64url'),
    type: 'public-key',
    clientExtensionResults: {},
    response: {
      clientDataJSON: clientData('webauthn.create', options.challenge).toString('base64url'),
      attestationObject: cbor(
        new Map<string, Cbor>([
          ['fmt', 'none'],
          ['attStmt', new Map<string, Cbor>()],
          ['authData', authData],
        ]),
      ).toString('base64url'),
      transports: ['internal'],
    },
  };
  const verified = await post(testApp, `${cookie}; ${challengeCookie}`, '/passkey/verify-registration', { response });
  if (verified.status !== 200) throw new Error(`Adding a passkey failed: ${verified.status}`);
  return { id, privateKey, owner: options.user.id };
}

/** Signs in on the device holding `cookie` with `passkey`; returns the status and the cookie set. */
async function signInWithPasskey(testApp: TestApp, cookie: string, passkey: Passkey) {
  const offered = await testApp.app.request(`${auth}/passkey/generate-authenticate-options`, { headers: { cookie } });
  const { challenge } = (await offered.json()) as { challenge: string };
  const authenticatorData = Buffer.concat([rpIdHash(), Buffer.from([0x05]), Buffer.from([0, 0, 0, 1])]);
  const clientDataJSON = clientData('webauthn.get', challenge);
  const signature = sign(
    'sha256',
    Buffer.concat([authenticatorData, createHash('sha256').update(clientDataJSON).digest()]),
    passkey.privateKey,
  );
  const response = {
    id: passkey.id.toString('base64url'),
    rawId: passkey.id.toString('base64url'),
    type: 'public-key',
    clientExtensionResults: {},
    response: {
      clientDataJSON: clientDataJSON.toString('base64url'),
      authenticatorData: authenticatorData.toString('base64url'),
      signature: signature.toString('base64url'),
      userHandle: Buffer.from(passkey.owner).toString('base64url'),
    },
  };
  const answered = await post(testApp, `${cookie}; ${cookiesSetBy(offered)}`, '/passkey/verify-authentication', {
    response,
  });
  return { status: answered.status, cookie: cookiesSetBy(answered) };
}

async function post(testApp: TestApp, cookie: string, path: string, body: unknown) {
  return await testApp.app.request(`${auth}${path}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', origin: site },
    body: JSON.stringify(body),
  });
}

function rpIdHash(): Buffer {
  return createHash('sha256').update('localhost').digest();
}

function clientData(type: string, challenge: string): Buffer {
  return Buffer.from(JSON.stringify({ type, challenge, origin: site, crossOrigin: false }));
}

type Cbor = number | string | Buffer | Map<number | string, Cbor>;

/** The bit of CBOR WebAuthn needs: small integers, text, bytes and maps. */
function cbor(value: Cbor): Buffer {
  if (typeof value === 'number') return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (typeof value === 'string') return Buffer.concat([head(3, Buffer.byteLength(value)), Buffer.from(value)]);
  if (Buffer.isBuffer(value)) return Buffer.concat([head(2, value.length), value]);
  return Buffer.concat([head(5, value.size), ...[...value].flatMap(([key, item]) => [cbor(key), cbor(item)])]);
}

function head(major: number, length: number): Buffer {
  if (length < 24) return Buffer.from([(major << 5) | length]);
  if (length < 256) return Buffer.from([(major << 5) | 24, length]);
  return Buffer.from([(major << 5) | 25, length >> 8, length & 0xff]);
}
