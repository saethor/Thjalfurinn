// Only for Better Auth's CLI, to regenerate schema.ts: `pnpm --filter @thjalfurinn/api auth:generate`.
// The running app builds Better Auth in better-auth.ts from the same options.
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { loginOptions } from './options.ts';
import * as schema from './schema.ts';

export const auth = betterAuth(
  loginOptions({
    // `schemaName` steers Better Auth's CLI into the `auth` schema.
    database: drizzleAdapter(drizzle.mock(), { provider: 'pg', schema, schemaName: 'auth' }),
    passkeySite: { rpID: 'localhost', origin: 'http://localhost:5173' },
    sendMagicLink: async () => {},
  }),
);
