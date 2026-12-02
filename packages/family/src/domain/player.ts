import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { InvalidPlayerDetails } from './errors.ts';

/** A Player as the Family context keeps it. Only the PIN's hash is ever stored (ADR 0001). */
export type Player = {
  id: PlayerId;
  /** The Parent who created the Player and gave Consent. An identity: Parents live in the auth tables. */
  parent: ParentId;
  name: string;
  /** The shirt number, 0 to 99. Siblings may share one. */
  number: number;
  pinHash: string;
  /** When the Parent ticked Consent (ADR 0017). */
  consentedAt: Date;
  /** Wrong PINs in a row since the last right one. */
  wrongPins: number;
  /** Until when entering Player Mode is refused after too many wrong PINs, or null. */
  lockedUntil: Date | null;
};

/** A Player's wrong PINs in a row, and their lockout. */
export type WrongPins = Pick<Player, 'wrongPins' | 'lockedUntil'>;

/** Wrong PINs in a row that lock a Player, and for how long (spec #35). */
export const PIN_TRIES = 5;
export const LOCKOUT_SECONDS = 60;

/** Seconds until the Player can try a PIN again, rounded up, or 0 when they can now. */
export function lockedFor({ lockedUntil }: WrongPins, now: Date): number {
  if (lockedUntil === null) return 0;
  return Math.max(0, Math.ceil((lockedUntil.getTime() - now.getTime()) / 1000));
}

/**
 * The wrong PINs after one more. The fifth in a row locks the Player for a minute and starts the
 * count again, so after the lockout they have five tries once more.
 */
export function afterWrongPin({ wrongPins }: WrongPins, now: Date): WrongPins {
  const inARow = wrongPins + 1;
  if (inARow < PIN_TRIES) return { wrongPins: inARow, lockedUntil: null };
  return { wrongPins: 0, lockedUntil: new Date(now.getTime() + LOCKOUT_SECONDS * 1000) };
}

/** What the Parent sets and changes about a Player. */
export type PlayerDetails = { name: string; number: number };

const NAME_LENGTH = { min: 1, max: 50 };
const NUMBER_RANGE = { min: 0, max: 99 };

/** The details as stored: the name trimmed. Throws `InvalidPlayerDetails` when one is out of range. */
export function checkDetails({ name, number }: PlayerDetails): PlayerDetails {
  const trimmed = name.trim();
  if (trimmed.length < NAME_LENGTH.min || trimmed.length > NAME_LENGTH.max) {
    throw new InvalidPlayerDetails(`A name is ${NAME_LENGTH.min} to ${NAME_LENGTH.max} characters.`);
  }
  if (!Number.isInteger(number) || number < NUMBER_RANGE.min || number > NUMBER_RANGE.max) {
    throw new InvalidPlayerDetails(`A shirt number is a whole number from ${NUMBER_RANGE.min} to ${NUMBER_RANGE.max}.`);
  }
  return { name: trimmed, number };
}

/** Throws `InvalidPlayerDetails` unless the PIN is exactly four digits. */
export function checkPin(pin: string): string {
  if (!/^\d{4}$/.test(pin)) throw new InvalidPlayerDetails('A PIN is exactly 4 digits.');
  return pin;
}

/**
 * Whether `name` would be confused with another of the same Parent's Players: names are compared
 * trimmed and case-insensitively, so siblings' Player Cards always differ.
 */
export function nameIsTaken(name: string, siblings: readonly Pick<Player, 'name'>[]): boolean {
  const key = nameKey(name);
  return siblings.some((sibling) => nameKey(sibling.name) === key);
}

function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase('is');
}
