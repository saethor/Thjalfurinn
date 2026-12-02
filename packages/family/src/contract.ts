import { oc } from '@orpc/contract';
import { z } from 'zod';
import { NAME_LENGTH, NUMBER_RANGE, PIN_PATTERN } from './domain/player-limits.ts';

// Public to apps/web: the Family context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.

// What a Player's name and shirt number may be, for the web app's form fields.
export { NAME_LENGTH, NUMBER_RANGE } from './domain/player-limits.ts';

// The limits the domain checks too (domain/player-limits.ts).
const name = z.string().trim().min(NAME_LENGTH.min).max(NAME_LENGTH.max);
const number = z.number().int().min(NUMBER_RANGE.min).max(NUMBER_RANGE.max);
const pin = z.string().regex(PIN_PATTERN);
const playerId = z.uuid();

/** What the Parent's own screens and the Switch Player picker see of a Player, and nothing more. */
const playerSummary = z.object({ id: z.string(), name: z.string(), number: z.number() });

const NameTaken = { status: 409, message: 'Another of your Players already has that name.' };
const NotYourPlayer = { status: 404, message: 'You have no Player with that id.' };
// The domain's own checks (domain/player.ts), behind the input's: reached only by input it lets through.
const InvalidPlayerDetails = { status: 400, message: 'A name, shirt number or PIN is out of range.' };
const ConsentMissing = { status: 400, message: 'A Player is created only with the Parent’s Consent.' };
const WrongPin = {
  status: 403,
  message: 'That PIN is wrong.',
  data: z.object({ attemptsLeft: z.number().int() }),
};
const PinLocked = {
  status: 429,
  message: 'Too many wrong PINs. Wait a minute and try again.',
  data: z.object({ retryAfterSeconds: z.number().int() }),
};

export const familyContract = {
  /**
   * Family. Which mode this device is in: the Parent's, or Player Mode for one of their Players.
   * GET, so the device can keep the last answer and open Player Mode with no wifi. `parentId` is
   * the signed-in Parent, whose Players' finished runs the device sends (ADR 0012).
   */
  device: oc
    .route({ method: 'GET' })
    .output(
      z.discriminatedUnion('mode', [
        z.object({ mode: z.literal('parent'), parentId: z.string(), isAdmin: z.boolean() }),
        z.object({ mode: z.literal('player'), parentId: z.string(), player: playerSummary }),
      ]),
    ),

  /**
   * Family. Puts this device into Player Mode for one of the Parent's Players, from the Parent home
   * or as Switch Player (ADR 0011). Five wrong PINs in a row lock that Player for a minute.
   */
  enterPlayerMode: oc
    .input(z.object({ playerId, pin }))
    .errors({ NotYourPlayer, WrongPin, PinLocked, InvalidPlayerDetails }),

  /** Family. The Parent's Players, oldest first. */
  players: oc.output(z.array(playerSummary)),

  /** Parent. Needs the Parent's Consent (ADR 0017). The PIN is stored hashed and never returned. */
  createPlayer: oc
    .input(z.object({ name, number, pin, consent: z.literal(true) }))
    .output(playerSummary)
    .errors({ NameTaken, InvalidPlayerDetails, ConsentMissing }),

  /** Parent. */
  updatePlayer: oc
    .input(z.object({ playerId, name, number }))
    .output(playerSummary)
    .errors({ NotYourPlayer, NameTaken, InvalidPlayerDetails }),

  /** Parent. A new PIN, which also clears any wrong-PIN lockout. */
  setPin: oc.input(z.object({ playerId, pin })).errors({ NotYourPlayer, InvalidPlayerDetails }),
};
