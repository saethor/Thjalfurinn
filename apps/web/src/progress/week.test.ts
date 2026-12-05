import { describe, expect, it } from 'vitest';
import { celebratesWeekMet, weekdays, weekShown } from './week.ts';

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

describe('the week the Vikan cell shows', () => {
  it('shows a quiet 0 / goal on Monday when the device kept an earlier week', () => {
    const shown = weekShown({ ...week, met: true }, '2026-03-09');

    expect([shown.trainedDays.length, shown.goal, shown.met, weekdays(shown, '2026-03-09')[0]?.today]).toEqual([
      0,
      3,
      false,
      true,
    ]);
  });

  it('shows the kept week as it is while it is still this week', () => {
    expect(weekShown(week, '2026-03-08')).toEqual(week);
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
