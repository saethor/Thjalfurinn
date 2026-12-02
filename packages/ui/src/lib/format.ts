/**
 * A Day (`YYYY-MM-DD`) written out in `locale`, for example "2. desember 2026". The Day is a date,
 * not an instant, so it is read and written in UTC and never shifts with the device's time zone.
 */
export function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}
