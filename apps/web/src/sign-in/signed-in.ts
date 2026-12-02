import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { hasPasskey, isSignedIn, signedInDevices } from './sign-in.ts';

/**
 * Whether a Parent is signed in on this device, asked again on every navigation and whenever the
 * app comes back into view, so a device signed out from another one lands on the sign-in screen.
 */
export const signedInQuery = queryOptions({ queryKey: ['signed-in'], queryFn: isSignedIn, staleTime: 0 });

/** Whether the signed-in Parent has a passkey, which decides the passkey offer and reminder. */
export const hasPasskeyQuery = queryOptions({ queryKey: ['has-passkey'], queryFn: hasPasskey });

/** The devices the signed-in Parent is signed in on. */
export const signedInDevicesQuery = queryOptions({ queryKey: ['signed-in-devices'], queryFn: signedInDevices });

/** For a route's `beforeLoad`: a signed-out visitor is sent to sign in. */
export async function sendSignedOutToSignIn({ context }: { context: { queryClient: QueryClient } }) {
  if (!(await context.queryClient.fetchQuery(signedInQuery))) throw redirect({ to: '/sign-in' });
}

/**
 * For the sign-in screen's `beforeLoad`: a Parent already signed in goes home. Otherwise nothing
 * read for a Parent outlives their session here, however it ended (signed out on another device).
 */
export async function sendSignedInHome({ context }: { context: { queryClient: QueryClient } }) {
  if (await context.queryClient.fetchQuery(signedInQuery)) throw redirect({ to: '/' });
  context.queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== signedInQuery.queryKey[0] });
}
