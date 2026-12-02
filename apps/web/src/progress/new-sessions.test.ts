import { describe, expect, it } from 'vitest';
import { isNew, seenAfter } from './new-sessions.ts';

describe('which Session cards are Nýtt', () => {
  it('marks the cards of Difficulties opened since the Player last looked', () => {
    expect([
      isNew('beginner', { seen: 'beginner', open: 'advanced' }),
      isNew('intermediate', { seen: 'beginner', open: 'advanced' }),
      isNew('advanced', { seen: 'beginner', open: 'advanced' }),
    ]).toEqual([false, true, true]);
  });

  it('marks no locked card', () => {
    expect(isNew('advanced', { seen: 'beginner', open: 'intermediate' })).toBe(false);
  });

  it('marks nothing when nothing has been seen on this device yet', () => {
    expect(isNew('intermediate', { seen: null, open: 'intermediate' })).toBe(false);
  });

  it('marks nothing again once the Player has seen what is open', () => {
    const seen = seenAfter('beginner', 'intermediate');

    expect(isNew('intermediate', { seen, open: 'intermediate' })).toBe(false);
  });

  it('never moves what was seen down, so a Difficulty opened again is not Nýtt twice', () => {
    const seen = seenAfter('advanced', 'intermediate');

    expect(isNew('advanced', { seen, open: 'advanced' })).toBe(false);
  });
});
