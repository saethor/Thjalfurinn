import { describe, expect, it } from 'vitest';
import { celebratesWeekMet, weekdays } from './week.ts';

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

describe('celebrating the week a run met, on its scoring screen', () => {
  it('celebrates a week met this week, any day of it', () => {
    expect(['2026-03-02', '2026-03-05', '2026-03-08'].map((today) => celebratesWeekMet('2026-03-02', today))).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("doesn't celebrate a late run that met a week that has ended", () => {
    expect(celebratesWeekMet('2026-03-02', '2026-03-10')).toBe(false);
  });

  it("doesn't celebrate a run that met no week", () => {
    expect(celebratesWeekMet(null, '2026-03-05')).toBe(false);
  });
});
