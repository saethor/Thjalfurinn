// `pnpm db:seed`: adds the dev fixtures, a Parent and their Player, to a local, migrated database.
// Run by hand after `pnpm db:migrate` and `pnpm db:content`; running it again adds nothing. The
// Parent is signed up the way any Parent is, by opening a magic link, and the Player is created
// through the router the API serves, so the fixtures are exactly what the app would make.
import { createRouterClient } from '@orpc/server';
import { createFamilyAdapters } from '@thjalfurinn/family';
import { createLibraryAdapters } from '@thjalfurinn/library';
import { createProgressAdapters } from '@thjalfurinn/progress';
import { createSharedAdapters } from '@thjalfurinn/shared';
import { createTrainingAdapters } from '@thjalfurinn/training';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { AppAdapters, MagicLinkEmail } from './adapters.ts';
import { createBetterAuthAdapter } from './auth/better-auth.ts';
import * as authSchema from './auth/schema.ts';
import { required } from './env.ts';
import { createLoggedErrorReports } from './error-reports.ts';
import { createRouter } from './router.ts';

/** The dev Parent: sign in as them with a magic link (EMAIL_OUTBOX_DIR has it). */
const devParent = 'foreldri@example.com';
/** Their Player, for Player Mode. */
const devPlayer = { name: 'Sara', number: 7, pin: '1234', consent: true } as const;

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

// Checked before anything else is read or connected, so a shared or production database is never touched.
const databaseUrl = required('DATABASE_URL');
const host = URL.canParse(databaseUrl) ? new URL(databaseUrl).hostname : '';
if (!localHosts.has(host)) {
  console.error(
    `db:seed only seeds a database on localhost, and DATABASE_URL points at "${host}". Nothing was written.`,
  );
  process.exit(1);
}

const baseURL = required('BETTER_AUTH_URL');
const pool = new Pool({ connectionString: databaseUrl });
try {
  const db = drizzle({ client: pool });
  const links: MagicLinkEmail[] = [];
  const adapters: AppAdapters = {
    shared: createSharedAdapters({ db }),
    family: createFamilyAdapters({ db }),
    // Nothing here reads the library's animations.
    library: createLibraryAdapters({
      db,
      animationsBaseUrl: required('R2_PUBLIC_BASE_URL'),
      animationFiles: 'unchecked',
    }),
    training: createTrainingAdapters({ db }),
    progress: createProgressAdapters({ db }),
    auth: createBetterAuthAdapter({
      database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
      secret: required('BETTER_AUTH_SECRET'),
      baseURL,
      adminEmail: required('ADMIN_EMAIL'),
      passkeySite: { rpID: required('PASSKEY_RP_ID'), origin: required('PASSKEY_ORIGIN') },
      email: { sendMagicLink: async (email) => void links.push(email) },
    }),
    webApp: { file: async () => null },
    errorReports: createLoggedErrorReports(),
  };

  // The Parent: asks for a link and opens it, which signs them up the first time.
  const asked = await adapters.auth.handle(
    new Request(new URL('/api/auth/sign-in/magic-link', baseURL), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '127.0.0.2' },
      body: JSON.stringify({ email: devParent, callbackURL: '/' }),
    }),
  );
  const link = links.at(-1)?.link;
  if (!asked.ok || link === undefined) throw new Error(`Asking for ${devParent}'s link answered ${asked.status}.`);
  const opened = await adapters.auth.handle(new Request(link, { headers: { 'x-real-ip': '127.0.0.2' } }));
  const cookie = opened.headers
    .getSetCookie()
    .map((set) => set.split(';')[0])
    .join('; ');
  const signedIn = await adapters.auth.signedInFor(new Request(baseURL, { headers: { cookie } }));
  if (signedIn === null) throw new Error(`Opening ${devParent}'s link didn't sign them in.`);
  console.log(`signed in ${devParent}`);

  // Their Player, through the router the API serves.
  const client = createRouterClient(createRouter(adapters), { context: { signedIn } });
  const players = await client.family.players();
  if (players.some((player) => player.name === devPlayer.name)) {
    console.log(`skipped ${devPlayer.name} (already one of ${devParent}'s Players)`);
  } else {
    await client.family.createPlayer(devPlayer);
    console.log(`created ${devPlayer.name}, number ${devPlayer.number}, PIN ${devPlayer.pin}`);
  }
} finally {
  await pool.end();
}
