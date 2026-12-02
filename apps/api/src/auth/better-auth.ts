// The auth adapter: a Parent's login account is Better Auth's "user", and this folder is the only
// place in the API that word may appear. Everything outside speaks of Parents.
import type { SignedIn } from '@thjalfurinn/shared';
import { type BetterAuthOptions, betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import type { Auth, Email } from '../adapters.ts';
import { loginOptions, magicLinkLimits, type PasskeySite } from './options.ts';

export type BetterAuthInfra = {
  /** Where Better Auth keeps its tables: Postgres's `auth` schema, or memory in tests. */
  database: BetterAuthOptions['database'];
  /** BETTER_AUTH_SECRET, at least 32 characters. */
  secret: string;
  /** BETTER_AUTH_URL, the origin Parents sign in on, which magic links point to. */
  baseURL: string;
  /** ADMIN_EMAIL: the account created with this email gets the `admin` role (ADR 0010). */
  adminEmail: string;
  /** PASSKEY_RP_ID and PASSKEY_ORIGIN. */
  passkeySite: PasskeySite;
  email: Email;
};

/** The real `auth` adapter: Parents sign in by magic link through Better Auth. */
export function createBetterAuthAdapter({
  database,
  secret,
  baseURL,
  adminEmail,
  passkeySite,
  email,
}: BetterAuthInfra): Auth {
  const login = loginOptions({
    database,
    passkeySite,
    sendMagicLink: async ({ email: to, url }) => await email.sendMagicLink({ to, link: url }),
  });
  const mayAskForLink = perEmailLimit(magicLinkLimits.perEmail);
  const betterAuthInstance = betterAuth({
    ...login,
    secret,
    baseURL,
    trustedOrigins: [baseURL],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Player Mode (ADR 0011): every endpoint but the exits, including any a new plugin adds, is
        // closed while this device's session has an active Player.
        if (!openInPlayerMode.has(ctx.path) && (await playerModeSession(ctx))) {
          throw new APIError('FORBIDDEN', { message: 'Closed in Player Mode.' });
        }
        if (ctx.path !== '/sign-in/magic-link') return;
        const to: unknown = ctx.body?.email;
        if (typeof to !== 'string') return;
        await refuseLinkToAnotherParent(ctx, to);
        if (!mayAskForLink(to, Date.now())) {
          throw new APIError('TOO_MANY_REQUESTS', {
            message: 'Too many sign-in links for this email. Try again later.',
          });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        // Leaving Player Mode (ADR 0011): an exit that signed the device in afresh deletes the
        // Player Mode session it replaces, so the old cookie can't bring Player Mode back.
        const fresh = ctx.context.newSession;
        if (!leavingPaths.has(ctx.path) || !fresh) return;
        const left = await playerModeSession(ctx);
        if (left && left.session.id !== fresh.session.id) {
          await ctx.context.internalAdapter.deleteSession(left.session.token);
        }
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: { ...user, role: sameEmail(user.email, adminEmail) ? 'admin' : 'user' } }),
        },
      },
    },
  });

  return {
    async signedInFor(request) {
      const found = await betterAuthInstance.api.getSession({ headers: request.headers });
      if (!found) return null;
      const signedIn: SignedIn = {
        parent: found.user.id,
        device: found.session.id,
        activePlayer: found.session.activePlayerId ?? null,
        isAdmin: (found.user.role ?? '').split(',').includes('admin'),
      };
      return signedIn;
    },
    handle: (request) => betterAuthInstance.handler(request),
    devices: {
      async enterPlayerMode(device, player) {
        const { adapter } = await betterAuthInstance.$context;
        await adapter.update({
          model: 'session',
          where: [{ field: 'id', value: device }],
          update: { activePlayerId: player },
        });
      },
    },
  };
}

/**
 * Better Auth's endpoints a device in Player Mode may still reach (ADR 0011): reading the session,
 * and the two ways out, passkey sign-in and magic-link sign-in.
 */
const openInPlayerMode = new Set([
  '/get-session',
  '/passkey/generate-authenticate-options',
  '/passkey/verify-authentication',
  '/sign-in/magic-link',
  '/magic-link/verify',
]);

/** The two exits: passkey sign-in and opening a magic link. */
const leavingPaths = new Set(['/passkey/verify-authentication', '/magic-link/verify']);

type AuthContext = Parameters<typeof getSessionFromCtx>[0];

/** The request's session when it holds an active Player, else null. */
async function playerModeSession(ctx: AuthContext) {
  const found = await getSessionFromCtx(ctx);
  return found?.session.activePlayerId ? found : null;
}

/** On a device in Player Mode, a link goes only to the Parent whose session holds the Player. */
async function refuseLinkToAnotherParent(ctx: AuthContext, to: string) {
  const inPlayerMode = await playerModeSession(ctx);
  if (inPlayerMode && !sameEmail(inPlayerMode.user.email, to)) {
    throw new APIError('FORBIDDEN', { message: 'In Player Mode a link goes only to its Parent.' });
  }
}

function sameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Whether one more magic link may be sent to an email at `now` (milliseconds): at most `max` in any
 * `window` seconds. Kept in this process's memory: the API runs as one replica, and a restart
 * forgetting the counts only lets a few more links out.
 */
function perEmailLimit({ window, max }: { window: number; max: number }) {
  const askedAt = new Map<string, number[]>();
  return (to: string, now: number): boolean => {
    if (askedAt.size > 10_000) forgetOld(askedAt, now - window * 1000);
    const key = to.trim().toLowerCase();
    const recent = (askedAt.get(key) ?? []).filter((at) => at > now - window * 1000);
    const allowed = recent.length < max;
    askedAt.set(key, allowed ? [...recent, now] : recent);
    return allowed;
  };
}

function forgetOld(askedAt: Map<string, number[]>, before: number) {
  for (const [key, times] of askedAt) if (times.every((at) => at <= before)) askedAt.delete(key);
}
