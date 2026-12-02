import { ORPCError } from '@orpc/client';
import { type QueryClient, queryOptions, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { reportError, reportRejectedRun } from '../error-reports.ts';
import { client, orpc } from '../lib/orpc.ts';
import { keptRunsQuery, readKeptRuns, updateKeptRun } from './kept-runs.ts';
import { afterSending, failedWith, type KeptRun, nextRetryAt, type Outcome, type Reason, toSend } from './outbox.ts';

// Sends the outbox (ADR 0012), in the page: on finishing a run, on app start, when the device comes
// online and when the app comes into view, then on a timer with backoff. `outbox.ts` decides what
// is sent and when; this only does the I/O.

/**
 * Whether the last try found the Parent's session ended while runs wait (signed out remotely, or
 * expired): someone has to sign in for them to be sent. Device state, kept in the query cache.
 */
export const parentMustSignInQuery = queryOptions({
  queryKey: ['parent-must-sign-in'],
  queryFn: () => false,
  staleTime: Number.POSITIVE_INFINITY,
  networkMode: 'always',
});

let sending: Promise<void> | null = null;
let nudgedWhileSending = false;
let timer: number | undefined;

/**
 * Sends the signed-in Parent's waiting runs. One send at a time: a nudge during a send runs another
 * once it's done, so a run kept meanwhile isn't left for the timer.
 */
export function sendKeptRuns(queryClient: QueryClient, reason: Reason): Promise<void> {
  if (sending !== null) {
    if (reason === 'nudged') nudgedWhileSending = true;
    return sending;
  }
  window.clearTimeout(timer);
  sending = sendOnce(queryClient, reason).finally(() => {
    sending = null;
    if (nudgedWhileSending) {
      nudgedWhileSending = false;
      sendKeptRuns(queryClient, 'nudged').catch(reportError);
    }
  });
  return sending;
}

async function sendOnce(queryClient: QueryClient, reason: Reason): Promise<void> {
  const kept = await readKeptRuns();
  if (!kept.some((run) => run.status === 'waiting')) return;
  const parentId = await signedInParent(queryClient);
  if (parentId === null) return;

  let recordedAny = false;
  for (const run of toSend(kept, parentId, Date.now(), reason)) {
    const outcome = await send(run);
    await updateKeptRun(run.facts.id, afterSending(run, outcome, Date.now()));
    recordedAny ||= outcome === 'recorded';
    queryClient.setQueryData(parentMustSignInQuery.queryKey, outcome === 'signedOut');
    if (outcome === 'signedOut') break;
  }

  await queryClient.invalidateQueries({ queryKey: keptRunsQuery.queryKey });
  if (recordedAny) await queryClient.invalidateQueries({ queryKey: orpc.training.lastIntensity.key() });
  retryLater(queryClient, nextRetryAt(await readKeptRuns(), parentId));
}

/** The Parent signed in on the device, or null when nobody is or Þjálfurinn can't say. */
async function signedInParent(queryClient: QueryClient): Promise<string | null> {
  try {
    const device = await client.family.device();
    queryClient.setQueryData(parentMustSignInQuery.queryKey, false);
    return device.parentId;
  } catch (error) {
    if (error instanceof ORPCError && error.status === 401) {
      queryClient.setQueryData(parentMustSignInQuery.queryKey, true);
    }
    return null;
  }
}

async function send(run: KeptRun): Promise<Outcome> {
  try {
    await client.training.recordRun(run.facts);
    return 'recorded';
  } catch (error) {
    if (!(error instanceof ORPCError)) return 'unreachable';
    const outcome = failedWith(error.status);
    if (outcome === 'rejected') reportRejectedRun(run.facts, error.status, String(error.code));
    return outcome;
  }
}

function retryLater(queryClient: QueryClient, at: number | null) {
  if (at === null) return;
  timer = window.setTimeout(
    () => {
      sendKeptRuns(queryClient, 'timer').catch(reportError);
    },
    Math.max(0, at - Date.now()),
  );
}

/** Sends the outbox when the app starts, comes online and comes into view. Mounted once, at the root. */
export function useSendingKeptRuns() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const nudge = () => {
      sendKeptRuns(queryClient, 'nudged').catch(reportError);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') nudge();
    };
    nudge();
    window.addEventListener('online', nudge);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', nudge);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [queryClient]);
}
