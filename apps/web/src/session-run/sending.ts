import { ORPCError } from '@orpc/client';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { reportError, reportRejectedRun } from '../error-reports.ts';
import { client, orpc } from '../lib/orpc.ts';
import { deviceQuery } from '../player-mode/device-query.ts';
import { refreshScoreboard } from '../progress/kept-scoreboard.ts';
import { afterSending, failedWith, nextRetryAt, type OutboxRun, type Outcome, type Reason, toSend } from './outbox.ts';
import { outboxQuery, readOutbox, updateOutboxRun } from './outbox-store.ts';
import { setParentMustSignIn } from './parent-must-sign-in.ts';

// Sends the Outbox (ADR 0012), in the page: on finishing a run, on app start, when the device comes
// online and when the app comes into view, then on a timer with backoff. `outbox.ts` decides what
// is sent and when; this only does the I/O.

let sending: Promise<void> | null = null;
let nudgedWhileSending = false;
let timer: number | undefined;

/**
 * Sends the signed-in Parent's waiting runs. One send at a time: a nudge during a send runs another
 * once it's done, so a run put in the Outbox meanwhile isn't left for the timer.
 */
export function sendOutbox(queryClient: QueryClient, reason: Reason): Promise<void> {
  if (sending !== null) {
    if (reason === 'nudged') nudgedWhileSending = true;
    return sending;
  }
  window.clearTimeout(timer);
  sending = sendOnce(queryClient, reason).finally(() => {
    sending = null;
    if (nudgedWhileSending) {
      nudgedWhileSending = false;
      nudgeOutbox(queryClient);
    }
  });
  return sending;
}

/**
 * Something makes trying now worth it (a run finished or stopped, the app started, came online or
 * into view): sends every waiting run. Nothing waits on it; a failure is reported, and the runs
 * stay in the Outbox for the next try.
 */
export function nudgeOutbox(queryClient: QueryClient): void {
  sendOutbox(queryClient, 'nudged').catch(reportError);
}

async function sendOnce(queryClient: QueryClient, reason: Reason): Promise<void> {
  const outbox = await readOutbox();
  if (!outbox.some((run) => run.status === 'waiting')) return;
  const parentId = await signedInParent(queryClient);
  if (parentId === null) return;

  let recordedAny = false;
  for (const run of toSend(outbox, parentId, Date.now(), reason)) {
    const outcome = await send(run);
    await updateOutboxRun(run.facts.id, afterSending(run, outcome, Date.now()));
    recordedAny ||= outcome === 'recorded';
    setParentMustSignIn(outcome === 'signedOut');
    if (outcome === 'signedOut') break;
  }

  await queryClient.invalidateQueries({ queryKey: outboxQuery.queryKey });
  if (recordedAny) {
    await queryClient.invalidateQueries({ queryKey: orpc.training.lastIntensity.key() });
    await refreshPlayersScoreboard(queryClient);
  }
  retryLater(queryClient, nextRetryAt(await readOutbox(), parentId));
}

/** The Parent signed in on the device, or null when nobody is or Þjálfurinn can't say. */
async function signedInParent(queryClient: QueryClient): Promise<string | null> {
  try {
    const device = await queryClient.fetchQuery(deviceQuery);
    setParentMustSignIn(false);
    return device.parentId;
  } catch (error) {
    if (error instanceof ORPCError && error.status === 401) setParentMustSignIn(true);
    return null;
  }
}

/** The server has new runs: the Player in Player Mode here gets their scoreboard, and so their locks, again. */
async function refreshPlayersScoreboard(queryClient: QueryClient): Promise<void> {
  const device = queryClient.getQueryData(deviceQuery.queryKey);
  if (device?.mode !== 'player') return;
  try {
    await refreshScoreboard(queryClient, device.player.id);
  } catch (error) {
    reportError(error);
  }
}

async function send(run: OutboxRun): Promise<Outcome> {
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
      sendOutbox(queryClient, 'timer').catch(reportError);
    },
    Math.max(0, at - Date.now()),
  );
}

/** Sends the Outbox when the app starts, comes online and comes into view. Mounted once, at the root. */
export function useSendingOutbox() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const nudge = () => nudgeOutbox(queryClient);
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
