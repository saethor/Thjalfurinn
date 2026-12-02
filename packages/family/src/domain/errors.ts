/** Another of the Parent's Players already has this name (compared trimmed, case-insensitively). */
export class NameTaken extends Error {
  override name = 'NameTaken';

  constructor() {
    super('Another of your Players already has that name.');
  }
}

/** The Player doesn't exist, or belongs to another Parent: the two are never told apart. */
export class NotYourPlayer extends Error {
  override name = 'NotYourPlayer';

  constructor(playerId: string) {
    super(`Player ${playerId} isn't one of this Parent's Players.`);
  }
}

/** A name, shirt number or PIN out of range. The contract refuses these first. */
export class InvalidPlayerDetails extends Error {
  override name = 'InvalidPlayerDetails';
}

/** Creating a Player without the Parent's Consent (ADR 0017). The contract refuses this first. */
export class ConsentMissing extends Error {
  override name = 'ConsentMissing';

  constructor() {
    super('A Player is created only with the Parent’s Consent.');
  }
}

/** A wrong PIN for the Player. `attemptsLeft` more in a row lock the Player for a minute. */
export class WrongPin extends Error {
  override name = 'WrongPin';

  readonly attemptsLeft: number;

  constructor(attemptsLeft: number) {
    super(`Wrong PIN; ${attemptsLeft} attempts left.`);
    this.attemptsLeft = attemptsLeft;
  }
}

/** Too many wrong PINs in a row: entering Player Mode as this Player is refused for a while. */
export class PinLocked extends Error {
  override name = 'PinLocked';

  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(`Locked after too many wrong PINs; try again in ${retryAfterSeconds} s.`);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
