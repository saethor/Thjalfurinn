import { describe, expect, it } from 'vitest';
import { sessionLength } from './session-length.ts';

describe('sessionLength', () => {
  it('adds a rest between Exercises, none after the last: seven at Miðlungs take 7 × 45 + 6 × 15 seconds', () => {
    expect(sessionLength(7, 'medium')).toBe(405);
  });

  it('is one work interval for a Session of one Exercise', () => {
    expect(sessionLength(1, 'hard')).toBe(60);
  });
});
