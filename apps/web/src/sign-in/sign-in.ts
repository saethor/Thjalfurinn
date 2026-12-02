// The only module in the web app that talks to Better Auth. Better Auth speaks of "users";
// everything outside this file speaks of Parents. Which mode the device is in will come from the
// contract (`family.device`, #45), never from Better Auth's session.
import { createAuthClient } from 'better-auth/client';
import { magicLinkClient } from 'better-auth/client/plugins';

// Better Auth is served on the web app's own origin (the API serves the app in production, and
// Vite proxies /api in development), so the session cookie is same-site.
const betterAuth = createAuthClient({
  baseURL: window.location.origin,
  plugins: [magicLinkClient()],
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

type BetterAuthError = { code?: string | undefined; message?: string | undefined; status: number };

function failure(error: BetterAuthError): Error {
  if (error.status === 429) return new TooManySignInLinks();
  return new SignInServiceFailed(`${error.status} ${error.code ?? error.message ?? ''}`.trim());
}

/**
 * Emails a sign-in link. Signing up and signing in are the same: opening the link creates the
 * Parent the first time (ADR 0010). The link opens home on whichever device it is opened on; a
 * link that has expired or was used opens the sign-in screen, which says so.
 */
export async function emailSignInLink(email: string): Promise<void> {
  const { error } = await betterAuth.signIn.magicLink({
    email,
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
