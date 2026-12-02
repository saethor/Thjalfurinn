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

/**
 * The week the Vikan cell shows: the kept week while it is still this week, and once a new week has
 * begun on this device, a quiet "0 / goal" with nothing filled. Nothing is said about the week before.
 */
export function weekShown(week: Week, today: string): Week {
  const monday = mondayOf(today);
  if (week.monday >= monday) return week;
  return { monday, trainedDays: [], goal: week.goal, met: false };
}

/**
 * Whether the scoring screen celebrates the week a run met (`runResult.weekMet`, its Monday): only
 * when it is this device's current week. A late run that met a week that has ended celebrates nothing.
 */
export function celebratesWeekMet(weekMet: string | null, today: string): boolean {
  return weekMet !== null && weekMet === mondayOf(today);
}

/** The Monday of the Monday–Sunday week a Day falls in. */
function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

/** Today's Day, `YYYY-MM-DD`, on this device's clock and in its time zone. */
export function todayHere(): string {
  const parts = new Intl.DateTimeFormat('en', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    new Date(),
  );
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
