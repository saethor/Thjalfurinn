import { describe, expect, it } from 'vitest';
import { afterSending, failedWith, nextRetryAt, type Outcome, toSend, waiting } from './outbox.ts';
import type { SessionRunFacts } from './session-run.ts';

const sara = 'parent-sara';
const jon = 'parent-jon';
const now = Date.UTC(2026, 11, 2, 17, 0, 0);
const minutes = (n: number) => n * 60 * 1000;

function facts(id: string): SessionRunFacts {
  return {
    id,
    playerId: 'player-anna',
    sessionId: 'fyrsta-aefing',
    intensity: 'light',
    exercises: [{ exerciseId: 'rulla', plannedSeconds: 30, doneSeconds: 30 }],
    startedAt: '2026-12-02T16:55:00.000Z',
    endedAt: '2026-12-02T16:56:00.000Z',
    timeZone: 'Atlantic/Reykjavik',
  };
}

/** The run after failing to send `times` times in a row, each at `now`. */
function afterFailures(times: number, outcome: Outcome = 'unreachable') {
  let run = waiting(facts('run-1'), sara);
  for (let i = 0; i < times; i++) {
    const next = afterSending(run, outcome, now);
    if (next === null) throw new Error('The run was sent');
    run = next;
  }
  return run;
}

describe('the outbox', () => {
  it('sends a waiting run straight away', () => {
    const run = waiting(facts('run-1'), sara);

    expect(toSend([run], sara, now, 'timer')).toEqual([run]);
  });

  it('sends only the signed-in Parent’s runs', () => {
    const saras = waiting(facts('run-1'), sara);
    const jons = waiting(facts('run-2'), jon);

    expect(toSend([saras, jons], sara, now, 'timer')).toEqual([saras]);
  });

  it('forgets a run once the server has recorded it', () => {
    expect(afterSending(waiting(facts('run-1'), sara), 'recorded', now)).toBeNull();
  });

  it('waits longer after each failure to reach the server', () => {
    const once = afterFailures(1);
    const twice = afterFailures(2);

    expect(toSend([once], sara, now, 'timer')).toEqual([]);
    expect(twice.retryAt - now).toBeGreaterThan(once.retryAt - now);
  });

  it('retries a run when its wait is over', () => {
    const run = afterFailures(1);

    expect(toSend([run], sara, run.retryAt, 'timer')).toEqual([run]);
  });

  it('never waits more than 5 minutes between tries', () => {
    expect(afterFailures(30).retryAt - now).toBe(minutes(5));
  });

  it('tries again at once when the device comes online or into view', () => {
    const run = afterFailures(10);

    expect(toSend([run], sara, now, 'nudged')).toEqual([run]);
  });

  it('marks a run the server rejects as failed and stops sending it', () => {
    const run = afterFailures(1, 'rejected');

    expect(run.status).toBe('failed');
    expect(toSend([run], sara, now + minutes(60), 'nudged')).toEqual([]);
  });

  it('keeps a run as it was when the Parent is no longer signed in', () => {
    const run = waiting(facts('run-1'), sara);

    expect(afterSending(run, 'signedOut', now)).toEqual(run);
  });

  it('wakes for the signed-in Parent’s soonest retry', () => {
    const soon = afterFailures(1);
    const later = { ...afterFailures(4), facts: facts('run-2') };
    const jons = { ...afterFailures(0), parentId: jon };

    expect(nextRetryAt([later, soon, jons], sara)).toBe(soon.retryAt);
    expect(nextRetryAt([afterFailures(1, 'rejected')], sara)).toBeNull();
  });

  it('retries after a server failure or when asked to slow down, gives up on a refusal, and waits for a Parent signed out', () => {
    expect([500, 503, 429, 400, 404, 409, 422, 401].map(failedWith)).toEqual([
      'unreachable',
      'unreachable',
      'unreachable',
      'rejected',
      'rejected',
      'rejected',
      'rejected',
      'signedOut',
    ]);
  });
});
