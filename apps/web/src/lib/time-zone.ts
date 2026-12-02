/** This device's IANA time zone, for a run's Day and the Player's week. */
export function timeZoneHere(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
