// The PIN pad a Player types their PIN on to enter Player Mode. The server is the check (it counts
// wrong PINs and locks the Player); this only keeps the pad in step with what it said.

const PIN_LENGTH = 4;

export type PinPad = {
  /** The digits typed so far. */
  digits: string;
  /** Four digits are typed: the PIN is ready to send. */
  complete: boolean;
  /** Tries left before the lockout, after a wrong PIN; null before any. */
  attemptsLeft: number | null;
  /** Until when (milliseconds since the epoch) the Player is locked out, or null. */
  lockedUntil: number | null;
};

export type PinPadEvent =
  | { type: 'pressed'; digit: string }
  | { type: 'erased' }
  /** The server said the PIN was wrong. */
  | { type: 'wrong'; attemptsLeft: number }
  /** The server said the Player is locked out until `until`. */
  | { type: 'locked'; until: number }
  /** The lockout's time ran out. */
  | { type: 'unlocked' }
  /** Sending the PIN failed for another reason: type it again. */
  | { type: 'failed' };

export const startingPinPad: PinPad = { digits: '', complete: false, attemptsLeft: null, lockedUntil: null };

export function pinPad(pad: PinPad, event: PinPadEvent): PinPad {
  switch (event.type) {
    case 'pressed': {
      if (pad.lockedUntil !== null || pad.complete) return pad;
      const digits = pad.digits + event.digit;
      return { ...pad, digits, complete: digits.length === PIN_LENGTH };
    }
    case 'erased':
      if (pad.complete) return pad;
      return { ...pad, digits: pad.digits.slice(0, -1) };
    case 'wrong':
      return { ...pad, digits: '', complete: false, attemptsLeft: event.attemptsLeft };
    case 'locked':
      return { ...pad, digits: '', complete: false, lockedUntil: event.until };
    case 'unlocked':
      return { ...startingPinPad };
    case 'failed':
      return { ...pad, digits: '', complete: false };
  }
}

/** Whole seconds left of a lockout at `now`, rounded up, so it never shows 0 while still locked. */
export function secondsLocked({ lockedUntil }: PinPad, now: number): number {
  if (lockedUntil === null) return 0;
  return Math.max(0, Math.ceil((lockedUntil - now) / 1000));
}
