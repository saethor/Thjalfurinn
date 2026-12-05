import { describe, expect, it } from 'vitest';
import { isLocked, nextToOpen } from './locks.ts';

const upToMidstig = {
  open: 'intermediate',
  trainedDays: 4,
  next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 },
} as const;

describe("a Session's lock on this device", () => {
  it('opens only Byrjandi when the device has kept nothing for the Player', () => {
    expect([isLocked('beginner', null), isLocked('intermediate', null), isLocked('advanced', null)]).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('opens every Difficulty up to the highest open one the server last gave', () => {
    expect([
      isLocked('beginner', upToMidstig),
      isLocked('intermediate', upToMidstig),
      isLocked('advanced', upToMidstig),
    ]).toEqual([false, false, true]);
  });
});

describe('the Næst opnast cell', () => {
  it('fills the bar over Miðstig’s span from the first Day', () => {
    const kept = {
      open: 'beginner',
      trainedDays: 2,
      next: { difficulty: 'intermediate', threshold: 3, spanFrom: 0 },
    } as const;

    expect(nextToOpen(kept)).toEqual({ difficulty: 'intermediate', done: 2, of: 3, daysLeft: 1 });
  });

  it('counts Framhald’s bar only over its own 7 Days after Miðstig', () => {
    expect(nextToOpen(upToMidstig)).toEqual({ difficulty: 'advanced', done: 1, of: 7, daysLeft: 6 });
  });

  it('counts the Days left to Framhald from the Player’s own Days when the Parent opened Miðstig early', () => {
    const openedByParent = {
      open: 'intermediate',
      trainedDays: 1,
      next: { difficulty: 'advanced', threshold: 10, spanFrom: 3 },
    } as const;

    expect(nextToOpen(openedByParent)).toEqual({ difficulty: 'advanced', done: 0, of: 7, daysLeft: 9 });
  });

  it('reads Allt opið once nothing is left to open', () => {
    expect(nextToOpen({ open: 'advanced', trainedDays: 12, next: null })).toBe('all-open');
  });
});
