// What a Player's details may be. One place for the contract's input and the domain's own checks;
// it imports nothing, so the contract can carry it to apps/web.

/** A name's length, trimmed. */
export const NAME_LENGTH = { min: 1, max: 50 };

/** The shirt number. Siblings may share one. */
export const NUMBER_RANGE = { min: 0, max: 99 };

/** A PIN: exactly four digits. */
export const PIN_PATTERN = /^\d{4}$/;
