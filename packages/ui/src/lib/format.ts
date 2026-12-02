/**
 * A Day (`YYYY-MM-DD`) written out in `locale`, for example "2. desember 2026". The Day is a date,
 * not an instant, so it is read and written in UTC and never shifts with the device's time zone.
 */
export function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * A duration in whole seconds as minutes and seconds, for example "6:45": a Session's length and the
 * Session Run's countdown. The same in every language, so it reads the same from three metres.
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

/** A whole number of Skill Points or a rating in `locale`, for example "1.200" in Icelandic. */
export function formatPoints(points: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(points);
}

/** An instant written out in `locale` and this device's time zone, for example "2. des. 2026, 18:40". */
export function formatInstant(instant: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(instant);
}
