/** A Parent's identity, by ID only: the Parent's account lives in the auth tables (ADR 0003). */
export type ParentId = string;

/** A Player's identity, by ID only: the Player lives in the `family` schema (ADR 0003). */
export type PlayerId = string;

/**
 * Who a request comes from: a Parent's session, and the Player it is in Player Mode for, if any
 * (ADR 0004). Each audience reads what it needs from this (ADR 0016).
 */
export type SignedIn = {
  parent: ParentId;
  activePlayer: PlayerId | null;
  isAdmin: boolean;
};
