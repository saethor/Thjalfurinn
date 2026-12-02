import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { reportError } from '../error-reports.ts';
import { orpc } from '../lib/orpc.ts';
import { couldNotReach } from '../offline/could-not-reach.ts';
import { keptRunsQuery } from '../session-run/kept-runs.ts';
import { readSavedRun, savedRunQuery, stopSavedRun } from '../session-run/saved-run.ts';
import { sendKeptRuns } from '../session-run/sending.ts';
import { signedInQuery } from '../sign-in/signed-in.ts';

/**
 * Which mode this device is in, the Parent's or Player Mode, asked again on every navigation. The
 * guards below only spare a screen that would be refused: the server is the check (ADR 0016).
 */
export const deviceQuery = orpc.family.device.queryOptions({ staleTime: 0 });

type Guarded = { context: { queryClient: QueryClient } };

/**
 * The device's mode, or null when Þjálfurinn can't be reached and the device has never kept an
 * answer. The screen opens then: it can't reach the server either, which is the check.
 */
async function askDevice({ context }: Guarded) {
  try {
    return await context.queryClient.fetchQuery(deviceQuery);
  } catch (error) {
    if (couldNotReach(error)) return null;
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
  if (device?.mode === 'player') throw redirect({ to: '/player' });
  if (device?.mode === 'parent') await stopRunLeftInPlayerMode(guarded.context.queryClient);
}

async function stopRunLeftInPlayerMode(queryClient: QueryClient) {
  if ((await readSavedRun()) === null) return;
  await stopSavedRun(Date.now());
  queryClient.setQueryData(savedRunQuery.queryKey, null);
  await queryClient.invalidateQueries({ queryKey: keptRunsQuery.queryKey });
  sendKeptRuns(queryClient, 'nudged').catch(reportError);
}

/** For a Player Mode screen's `beforeLoad`: a device not in Player Mode goes to the Parent home. */
export async function sendParentHome(guarded: Guarded) {
  const device = await askDevice(guarded);
  if (device?.mode === 'parent') throw redirect({ to: '/' });
}

/**
 * After a Player enters Player Mode, or another Player switches in: nothing read for the device's
 * previous mode or Player is kept.
 */
export function forgetAllButSignIn(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== signedInQuery.queryKey[0] });
}
