import type { Scoreboard } from './locks.ts';

/** The Player's week, as the server last gave it. */
export type Week = Scoreboard['week'];

/** One of the Vikan cell's seven weekdays. */
export type Weekday = { day: string; trained: boolean; today: boolean };

/**
 * The week's seven Days, Monday to Sunday: the Trained Days filled, and today outlined. A kept week
 * that is no longer this week has no today.
 */
export function weekdays(week: Pick<Week, 'monday' | 'trainedDays'>, today: string): Weekday[] {
  const trained = new Set(week.trainedDays);
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(`${week.monday}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    const day = date.toISOString().slice(0, 10);
    return { day, trained: trained.has(day), today: day === today };
  });
}

/** Today's Day, `YYYY-MM-DD`, on this device's clock and in its time zone. */
export function todayHere(): string {
  const parts = new Intl.DateTimeFormat('en', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    new Date(),
  );
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
