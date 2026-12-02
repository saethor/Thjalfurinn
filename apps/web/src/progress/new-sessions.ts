import type { Difficulty } from '../i18n/difficulty-names.ts';
import { isLocked } from './locks.ts';

/**
 * The highest open Difficulty and the highest one the Player has seen open on this device, or null
 * when this device hasn't shown them any yet.
 */
export type SeenAndOpen = { seen: Difficulty | null; open: Difficulty };

/**
 * Whether a Session card of this Difficulty carries "Nýtt": it opened since the Player last looked.
 * With nothing seen on this device yet, nothing is new.
 */
export function isNew(difficulty: Difficulty, { seen, open }: SeenAndOpen): boolean {
  if (seen === null) return false;
  return isLocked(difficulty, { open: seen }) && !isLocked(difficulty, { open });
}

/** What the Player has seen once they've looked at what's open: it only ever moves up. */
export function seenAfter(seen: Difficulty | null, open: Difficulty): Difficulty {
  if (seen === null) return open;
  return isLocked(open, { open: seen }) ? open : seen;
}
