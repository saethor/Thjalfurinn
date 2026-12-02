import { passkey } from '@better-auth/passkey';
import type { BetterAuthOptions } from 'better-auth';
import { APIError, getSessionFromCtx } from 'better-auth/api';
import { admin, magicLink } from 'better-auth/plugins';

const minutes = 60;
const days = 24 * 60 * minutes;

/** How many magic links may be asked for, and over how many seconds (ADR 0010). Tunable. */
export const magicLinkLimits = {
  perIp: { window: 10 * minutes, max: 10 },
  perEmail: { window: 10 * minutes, max: 3 },
};

/** Where passkeys work: the site's domain and the origin pages run on (localhost in development). */
export type PasskeySite = {
  /** PASSKEY_RP_ID: the domain a passkey is bound to, `thjalfurinn.saethor.is` in production. */
  rpID: string;
  /** PASSKEY_ORIGIN: the web app's origin, without a trailing `/`. */
  origin: string;
};

/**
 * The Better Auth options that decide how Parents sign in and what Better Auth's tables look like.
 * The app (better-auth.ts) and Better Auth's CLI (cli-config.ts) both build from these, so the
 * generated schema can't drift from the running app.
 */
export function loginOptions({
  database,
  passkeySite,
  sendMagicLink,
}: {
  database: BetterAuthOptions['database'];
  passkeySite: PasskeySite;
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
      additionalFields: {
        // Player Mode (ADR 0004): the Player this device is in Player Mode for. Written only by our
        // server when a Player types their PIN (family.enterPlayerMode), never by a client.
        activePlayerId: { type: 'string', required: false, input: false },
      },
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
      // Our own UI offers one after sign-in (ADR 0011). Discoverable, so signing in needs no email.
      // User verification is required: a passkey also leaves Player Mode, so the device must check
      // the Parent is holding it, not only that it's unlocked.
      passkey({
        rpID: passkeySite.rpID,
        rpName: 'Þjálfurinn',
        origin: passkeySite.origin,
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        // Leaving Player Mode (ADR 0011): on a device in Player Mode only the passkey of the Parent
        // whose session holds the Player may sign in. better-auth.ts then deletes that session.
        authentication: {
          async afterVerification({ ctx, clientData }) {
            const found = await getSessionFromCtx(ctx);
            if (!found?.session.activePlayerId) return;
            const passkey = await ctx.context.adapter.findOne<{ userId: string }>({
              model: 'passkey',
              where: [{ field: 'credentialID', value: clientData.id }],
            });
            if (passkey?.userId !== found.user.id) {
              throw new APIError('FORBIDDEN', { message: 'Only the Parent who started Player Mode can leave it.' });
            }
          },
        },
      }),
      admin(),
    ],
  } satisfies BetterAuthOptions;
}
