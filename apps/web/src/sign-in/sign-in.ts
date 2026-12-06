// The only module in the web app that talks to Better Auth. Better Auth speaks of "users";
// everything outside this file speaks of Parents. Which mode the device is in will come from the
// contract (`family.device`, #45), never from Better Auth's session.
import { passkeyClient } from '@better-auth/passkey/client';
import { createAuthClient } from 'better-auth/client';
import { magicLinkClient } from 'better-auth/client/plugins';
import { signInArrivalSearch } from '../brand/arrival.ts';
import { fetchOrCouldNotReach } from '../offline/could-not-reach.ts';

// Better Auth is served on the web app's own origin (the API serves the app in production, and
// Vite proxies /api in development), so the session cookie is same-site. A request nothing answers
// fails as `CouldNotReach`, like the contract's.
const betterAuth = createAuthClient({
  baseURL: window.location.origin,
  fetchOptions: { customFetchImpl: fetchOrCouldNotReach },
  plugins: [magicLinkClient(), passkeyClient()],
});

/** Too many sign-in links were asked for, for this email or from this network. */
export class TooManySignInLinks extends Error {
  constructor() {
    super('Too many sign-in links were asked for. Try again in a few minutes.');
    this.name = 'TooManySignInLinks';
  }
}

/** Signing in or out failed for any other reason: Þjálfurinn couldn't be reached, or it failed. */
export class SignInServiceFailed extends Error {
  constructor(detail: string) {
    super(`Signing in or out failed: ${detail}`);
    this.name = 'SignInServiceFailed';
  }
}

/** The passkey wasn't used: the Parent cancelled, or this device has no passkey for Þjálfurinn. */
export class PasskeyNotUsed extends Error {
  constructor() {
    super('No passkey was used.');
    this.name = 'PasskeyNotUsed';
  }
}

/** Leaving Player Mode: the passkey used belongs to someone other than the Parent who started it. */
export class NotThisParentsPasskey extends Error {
  constructor() {
    super("The passkey isn't the Parent's who started Player Mode.");
    this.name = 'NotThisParentsPasskey';
  }
}

type BetterAuthError = { code?: string | undefined; message?: string | undefined; status: number };

function failure(error: BetterAuthError): Error {
  if (error.status === 429) return new TooManySignInLinks();
  return new SignInServiceFailed(`${error.status} ${error.code ?? error.message ?? ''}`.trim());
}

/** A WebAuthn failure (cancelled, timed out, no passkey) is 400; a passkey the server doesn't know, 401. */
function passkeyFailure(error: BetterAuthError): Error {
  if (error.status === 400 || error.status === 401) return new PasskeyNotUsed();
  if (error.status === 403) return new NotThisParentsPasskey();
  return failure(error);
}

/**
 * Emails a sign-in link. Signing up and signing in are the same: opening the link creates the
 * Parent the first time (ADR 0010). The link opens home on whichever device it is opened on, and
 * the passkey offer the first time (ADR 0011); a link that has expired or was used opens the
 * sign-in screen, which says so. Where it lands is marked, so Steini flies in from the sign-in screen.
 */
export async function emailSignInLink(email: string): Promise<void> {
  const { error } = await betterAuth.signIn.magicLink({
    email,
    callbackURL: `/${signInArrivalSearch}`,
    newUserCallbackURL: `/passkey${signInArrivalSearch}`,
    errorCallbackURL: '/sign-in?link=expired',
  });
  if (error) throw failure(error);
}

/**
 * Leaving Player Mode by email (ADR 0011): sends a sign-in link to the Parent whose session holds
 * the Player, the only address the server will send one to. Opening it on this device ends Player
 * Mode here.
 */
export async function emailLeavingLink(): Promise<void> {
  const session = await betterAuth.getSession();
  if (session.error) throw failure(session.error);
  if (session.data === null) throw new SignInServiceFailed('signed out');
  const { error } = await betterAuth.signIn.magicLink({
    email: session.data.user.email,
    callbackURL: '/',
    errorCallbackURL: '/sign-in?link=expired',
  });
  if (error) throw failure(error);
}

/** Whether a Parent is signed in on this device. */
export async function isSignedIn(): Promise<boolean> {
  const { data, error } = await betterAuth.getSession();
  if (error) throw failure(error);
  return data !== null;
}

/** Signs the Parent out on this device. */
export async function signOut(): Promise<void> {
  const { error } = await betterAuth.signOut();
  if (error) throw failure(error);
}

/** Whether this browser can make and use passkeys at all. */
export function passkeysWork(): boolean {
  return typeof window.PublicKeyCredential === 'function';
}

/**
 * Signs a Parent in with a passkey on this device. In Player Mode it's the way out, and only the
 * passkey of the Parent who started Player Mode works (`NotThisParentsPasskey` otherwise).
 */
export async function signInWithPasskey(): Promise<void> {
  const { error } = await betterAuth.signIn.passkey();
  if (error) throw passkeyFailure(error);
}

/** Whether the signed-in Parent has added a passkey, on any device. */
export async function hasPasskey(): Promise<boolean> {
  const { data, error } = await betterAuth.passkey.listUserPasskeys();
  if (error) throw failure(error);
  return data.length > 0;
}

/** Asks this device to make a passkey for the signed-in Parent, checked by its lock (ADR 0011). */
export async function addPasskey(): Promise<void> {
  const { error } = await betterAuth.passkey.addPasskey();
  if (error) throw passkeyFailure(error);
}

/** A device the Parent is signed in on. */
export type SignedInDevice = {
  /** Identifies the device's session; pass it to `signOutDevice`. */
  id: string;
  /** The browser's User-Agent when it signed in, if it sent one. */
  agent: string | null;
  signedInAt: Date;
  lastUsedAt: Date;
  isThisDevice: boolean;
};

/** The devices the signed-in Parent is signed in on, most recently used first. */
export async function signedInDevices(): Promise<SignedInDevice[]> {
  const [sessions, current] = await Promise.all([betterAuth.listSessions(), betterAuth.getSession()]);
  if (sessions.error) throw failure(sessions.error);
  if (current.error) throw failure(current.error);
  const thisToken = current.data?.session.token;
  return sessions.data
    .map((session) => ({
      id: session.token,
      agent: session.userAgent ?? null,
      signedInAt: new Date(session.createdAt),
      lastUsedAt: new Date(session.updatedAt),
      isThisDevice: session.token === thisToken,
    }))
    .sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime());
}

/** Signs one of the Parent's devices out. It lands on the sign-in screen next time it asks. */
export async function signOutDevice(id: string): Promise<void> {
  const { error } = await betterAuth.revokeSession({ token: id });
  if (error) throw failure(error);
}
