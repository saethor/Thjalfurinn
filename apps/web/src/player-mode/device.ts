import { ORPCError } from '@orpc/client';
import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { couldNotReach } from '../offline/could-not-reach.ts';
import { outboxQuery } from '../session-run/outbox-store.ts';
import { readSavedRun, savedRunQuery, stopSavedRun } from '../session-run/saved-run.ts';
import { nudgeOutbox } from '../session-run/sending.ts';
import { signedInQuery } from '../sign-in/signed-in.ts';
import { deviceQuery } from './device-query.ts';
import { homeFor } from './where-to.ts';

type Guarded = { context: { queryClient: QueryClient } };

/**
 * The device's mode, or null when Þjálfurinn can't be reached and the device has never kept an
 * answer, or nobody is signed in (`_signed-in` has decided where such a Device goes, story 88).
 * The screen opens then: it can't reach the server either, which is the check.
 */
async function askDevice({ context }: Guarded) {
  try {
    return await context.queryClient.fetchQuery(deviceQuery);
  } catch (error) {
    if (couldNotReach(error)) return null;
    if (error instanceof ORPCError && error.status === 401) return null;
    throw error;
  }
}

/**
 * For a Parent screen's `beforeLoad`: a device in Player Mode goes to the Player Mode home. On a
 * device out of Player Mode, a run saved there is stopped and goes to the outbox, however Player
 * Mode was left (the passkey, or the emailed link opened here): a run never outlives it.
 */
export async function sendPlayerModeHome(guarded: Guarded) {
  const device = await askDevice(guarded);
  const home = homeFor('parent', device);
  if (home !== null) throw redirect({ to: home });
  if (device?.mode === 'parent') await stopRunLeftInPlayerMode(guarded.context.queryClient);
}

async function stopRunLeftInPlayerMode(queryClient: QueryClient) {
  if ((await readSavedRun()) === null) return;
  await stopSavedRun(Date.now());
  queryClient.setQueryData(savedRunQuery.queryKey, null);
  await queryClient.invalidateQueries({ queryKey: outboxQuery.queryKey });
  nudgeOutbox(queryClient);
}

/** For a Player Mode screen's `beforeLoad`: a device not in Player Mode goes to the Parent home. */
export async function sendParentHome(guarded: Guarded) {
  const home = homeFor('player', await askDevice(guarded));
  if (home !== null) throw redirect({ to: home });
}

/**
 * After a Player enters Player Mode, or another Player switches in: nothing read for the device's
 * previous mode or Player is kept.
 */
export function forgetAllButSignIn(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== signedInQuery.queryKey[0] });
}
