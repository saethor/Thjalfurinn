// Test-only: in-memory fakes and behaviour suites for the Shared context's ports.
import type { Clock, Ids } from '../application/clock-and-ids.ts';
import type { SharedAdapters } from '../application/shared-adapters.ts';

export type { Clock, Ids } from '../application/clock-and-ids.ts';

export function createSharedFakes(): SharedAdapters {
  return {};
}

/** A clock that stands still at `at` until a test sets it. */
export function createFakeClock(at: Date = new Date('2026-09-01T17:00:00Z')): Clock & { set(at: Date): void } {
  let now = at;
  return {
    now: () => new Date(now),
    set: (next) => {
      now = next;
    },
  };
}

/** Ids that count up, in UUID form so they pass the same checks as real ones, and sort by creation. */
export function createFakeIds(): Ids {
  let count = 0;
  return {
    next: () => {
      count++;
      return `00000000-0000-7000-8000-${count.toString().padStart(12, '0')}`;
    },
  };
}
