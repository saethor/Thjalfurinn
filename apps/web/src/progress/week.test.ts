import { describe, expect, it } from 'vitest';
import { weekdays } from './week.ts';

const week = { monday: '2026-03-02', trainedDays: ['2026-03-02', '2026-03-05'], goal: 3, met: false };

describe("the Vikan cell's weekdays", () => {
  it('fills the Trained Days and outlines today, Monday to Sunday', () => {
    expect(weekdays(week, '2026-03-06').map(({ trained, today }) => [trained, today])).toEqual([
      [true, false],
      [false, false],
      [false, false],
      [true, false],
      [false, true],
      [false, false],
      [false, false],
    ]);
  });

  it('outlines no day when the kept week is not this week', () => {
    expect(weekdays(week, '2026-03-10').some(({ today }) => today)).toBe(false);
  });
});
