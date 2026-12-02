import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { orpc } from '../lib/orpc.ts';
import { signedInQuery } from '../sign-in/signed-in.ts';

/**
 * Which mode this device is in, the Parent's or Player Mode, asked again on every navigation. The
 * guards below only spare a screen that would be refused: the server is the check (ADR 0016).
 */
export const deviceQuery = orpc.family.device.queryOptions({ staleTime: 0 });

type Guarded = { context: { queryClient: QueryClient } };

/** For a Parent screen's `beforeLoad`: a device in Player Mode goes to the Player Mode home. */
export async function sendPlayerModeHome({ context }: Guarded) {
  const device = await context.queryClient.fetchQuery(deviceQuery);
  if (device.mode === 'player') throw redirect({ to: '/player' });
}

/** For a Player Mode screen's `beforeLoad`: a device not in Player Mode goes to the Parent home. */
export async function sendParentHome({ context }: Guarded) {
  const device = await context.queryClient.fetchQuery(deviceQuery);
  if (device.mode === 'parent') throw redirect({ to: '/' });
}

/**
 * After a Player enters Player Mode, or another Player switches in: nothing read for the device's
 * previous mode or Player is kept.
 */
export function forgetAllButSignIn(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== signedInQuery.queryKey[0] });
}
