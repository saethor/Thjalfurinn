import type { BetterAuthOptions } from 'better-auth';
import { admin, magicLink } from 'better-auth/plugins';

const minutes = 60;
const days = 24 * 60 * minutes;

/** How many magic links may be asked for, and over how many seconds (ADR 0010). Tunable. */
export const magicLinkLimits = {
  perIp: { window: 10 * minutes, max: 10 },
  perEmail: { window: 10 * minutes, max: 3 },
};

/**
 * The Better Auth options that decide how Parents sign in and what Better Auth's tables look like.
 * The app (better-auth.ts) and Better Auth's CLI (cli-config.ts) both build from these, so the
 * generated schema can't drift from the running app.
 */
export function loginOptions({
  database,
  sendMagicLink,
}: {
  database: BetterAuthOptions['database'];
  sendMagicLink: (link: { email: string; url: string }) => Promise<void>;
}) {
  return {
    database,
    // Long and rolling: a family tablet stays signed in while it's used at least every 60 days.
    // No cookie cache: Player Mode checks must never read a stale session (spec #35).
    session: {
      expiresIn: 60 * days,
      updateAge: 1 * days,
      cookieCache: { enabled: false },
    },
    // On in every environment, so the limits hold in development and tests as in production. Kept
    // in the database, so a deploy doesn't reset them.
    rateLimit: { enabled: true, storage: 'database' },
    advanced: {
      // Railway's edge puts the client's address here. Without it (local development) every
      // request counts as 127.0.0.1.
      ipAddress: { ipAddressHeaders: ['x-real-ip'] },
    },
    plugins: [
      // Sign-up is open (ADR 0010): a new email becomes a Parent when its link is opened. The
      // token is stored hashed, so reading the database can't sign anyone in.
      magicLink({
        storeToken: 'hashed',
        // Long enough to open on the family tablet; the email says so.
        expiresIn: 15 * minutes,
        rateLimit: magicLinkLimits.perIp,
        sendMagicLink: async ({ email, url }) => await sendMagicLink({ email, url }),
      }),
      admin(),
    ],
  } satisfies BetterAuthOptions;
}
