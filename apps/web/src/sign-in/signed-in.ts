import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { couldNotReach } from '../offline/could-not-reach.ts';
import { forgetDeviceMode, lastDeviceQuery } from '../offline/on-device.ts';
import { signedOutGoesTo } from '../player-mode/where-to.ts';
import { outboxQuery } from '../session-run/outbox-store.ts';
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

/**
 * For a route's `beforeLoad`: a signed-out visitor is sent to sign in, unless the Device was in
 * Player Mode with runs waiting, which stays on the Player Mode home (`signedOutGoesTo`). With no
 * wifi the device can't know, so the screen opens: whatever it sends waits until Þjálfurinn is
 * reached, and asks.
 */
export async function sendSignedOutToSignIn({
  context,
  location,
}: {
  context: { queryClient: QueryClient };
  location: { pathname: string };
}) {
  let signedIn: boolean;
  try {
    signedIn = await context.queryClient.fetchQuery(signedInQuery);
  } catch (error) {
    if (couldNotReach(error)) return;
    throw error;
  }
  if (signedIn) return;
  const to = await whereSignedOutGoes(context.queryClient);
  if (location.pathname !== to) throw redirect({ to });
}

/** Where this Device goes now that nobody is signed in on it, from what it kept. */
export async function whereSignedOutGoes(queryClient: QueryClient): Promise<'/player' | '/sign-in'> {
  const [lastDevice, outbox] = await Promise.all([
    queryClient.fetchQuery(lastDeviceQuery),
    queryClient.fetchQuery(outboxQuery),
  ]);
  return signedOutGoesTo(lastDevice, outbox);
}

/**
 * For the sign-in screen's `beforeLoad`: a Parent already signed in goes home. Otherwise nothing
 * read for a Parent outlives their session here, however it ended (signed out on another device).
 */
export async function sendSignedInHome({ context }: { context: { queryClient: QueryClient } }) {
  if (await context.queryClient.fetchQuery(signedInQuery)) throw redirect({ to: '/' });
  context.queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== signedInQuery.queryKey[0] });
  await forgetDeviceMode();
}
