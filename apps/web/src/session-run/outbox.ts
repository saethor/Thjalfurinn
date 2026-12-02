import type { SessionRunFacts } from './session-run.ts';

// The outbox (ADR 0012): finished Session Runs wait on the device, tagged with the Parent whose
// Player ran them, until the server has recorded them. These pure functions decide what is sent
// and when; `outbox-store.ts` keeps the runs and `sending.ts` sends them.

/** A finished run on the device that the server hasn't recorded. */
export type OutboxRun = {
  facts: SessionRunFacts;
  /** The Parent whose Player ran it: it is only ever sent while they are signed in. */
  parentId: string;
  /** `failed`: the server rejected it. It is kept, and never sent again. */
  status: 'waiting' | 'failed';
  /** Tries in a row that couldn't reach the server, or that the server failed. */
  failures: number;
  /** Not tried again by the timer before this instant (epoch ms). */
  retryAt: number;
};

/** How a try to send a run went. */
export type Outcome =
  /** The server has it (now, or from an earlier try). */
  | 'recorded'
  /** No network, or the server failed (5xx): try again later. */
  | 'unreachable'
  /** The server refused the run itself (4xx): trying again won't help. */
  | 'rejected'
  /** The Parent's session has ended: wait until they sign in again. */
  | 'signedOut';

/** Why sending was started: the retry timer, or something that makes trying now worth it. */
export type Reason = 'timer' | 'nudged';

const FIRST_RETRY_DELAY = 2 * 1000;
const MAX_RETRY_DELAY = 5 * 60 * 1000;

/**
 * What an HTTP status from the server means for a run. A 401 is a session that has ended (signed
 * out, signed out remotely, expired), not a fault in the run: it waits for the Parent.
 */
export function failedWith(status: number): Exclude<Outcome, 'recorded'> {
  if (status === 401) return 'signedOut';
  // Asked to slow down, or the request timed out: the run itself is fine.
  if (status === 408 || status === 429) return 'unreachable';
  if (status >= 400 && status < 500) return 'rejected';
  return 'unreachable';
}

/** A run that has just finished, waiting to be sent at once. */
export function waiting(facts: SessionRunFacts, parentId: string): OutboxRun {
  return { facts, parentId, status: 'waiting', failures: 0, retryAt: 0 };
}

/**
 * The runs to send now, for the Parent signed in on the device. The timer respects each run's
 * wait; coming online, into view, starting the app or finishing a run tries every waiting run.
 */
export function toSend(runs: readonly OutboxRun[], signedInParent: string, now: number, reason: Reason): OutboxRun[] {
  return runs.filter(
    (run) => run.parentId === signedInParent && run.status === 'waiting' && (reason === 'nudged' || run.retryAt <= now),
  );
}

/** The run after a try to send it at `now`, or null once the server has it. */
export function afterSending(run: OutboxRun, outcome: Outcome, now: number): OutboxRun | null {
  switch (outcome) {
    case 'recorded':
      return null;
    case 'unreachable': {
      const failures = run.failures + 1;
      return { ...run, failures, retryAt: now + retryDelay(failures) };
    }
    case 'rejected':
      return { ...run, status: 'failed' };
    case 'signedOut':
      return run;
  }
}

/** Doubles with each failure, from 2 seconds up to 5 minutes. */
function retryDelay(failures: number): number {
  return Math.min(FIRST_RETRY_DELAY * 2 ** Math.min(failures - 1, 30), MAX_RETRY_DELAY);
}

/** When the timer should next try the signed-in Parent's runs, or null when none is waiting. */
export function nextRetryAt(runs: readonly OutboxRun[], signedInParent: string): number | null {
  const times = runs
    .filter((run) => run.parentId === signedInParent && run.status === 'waiting')
    .map((run) => run.retryAt);
  return times.length === 0 ? null : Math.min(...times);
}
