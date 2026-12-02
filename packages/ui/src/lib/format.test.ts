import { describe, expect, it } from 'vitest';
import { formatDuration } from './format.ts';

describe('formatDuration', () => {
  it.each([
    [405, '6:45'],
    [65, '1:05'],
    [45, '0:45'],
    [3600, '60:00'],
  ])('writes %i seconds as minutes and two-digit seconds: %s', (seconds, shown) => {
    expect(formatDuration(seconds)).toBe(shown);
  });
});
