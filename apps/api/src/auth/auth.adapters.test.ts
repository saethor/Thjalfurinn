import { expect, it } from 'vitest';
import { createRealApp, realAppAdminEmail } from '../real-app.ts';

const { app, adapters, emails } = createRealApp();

// The rate limits are kept in the database, so each run asks from an address of its own.
const ip = `10.${randomByte()}.${randomByte()}.${randomByte()}`;

// The only test against Better Auth's tables in Postgres: an emailed link signs a Parent in, and
// the Admin's role is stored. Every other sign-in rule is tested on the in-memory database.
it('signs a Parent in by magic link, and keeps the Admin role', async () => {
  // A fresh address each run: the adapter suite never empties its database.
  const email = `parent-${crypto.randomUUID()}@example.com`;
  const parent = await signIn(email);
  const admin = await signIn(realAppAdminEmail);

  expect([parent?.isAdmin, admin?.isAdmin]).toEqual([false, true]);
});

async function signIn(email: string) {
  await app.request('http://localhost:4000/api/auth/sign-in/magic-link', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': ip },
    body: JSON.stringify({ email, callbackURL: '/' }),
  });
  const link = emails.findLast((sent) => sent.to === email)?.link;
  if (link === undefined) throw new Error(`No link was emailed to ${email}.`);
  const opened = await app.request(link);
  const cookie = opened.headers
    .getSetCookie()
    .map((set) => set.split(';')[0])
    .join('; ');
  return await adapters.auth.signedInFor(new Request('http://localhost:4000/rpc', { headers: { cookie } }));
}

function randomByte(): number {
  return crypto.getRandomValues(new Uint8Array(1))[0] ?? 0;
}
