import type { Clock, Ids, ParentId, PlayerId } from '@thjalfurinn/shared';
import type { Player, PlayerDetails } from '../domain/player.ts';

/** Every port the Family context needs. main.ts passes the real adapters, tests the fakes from `./testing`. */
export type FamilyAdapters = {
  players: Players;
  pins: Pins;
  clock: Clock;
  ids: Ids;
};

export type Players = {
  /** The Parent's Players, oldest first. */
  ofParent(parent: ParentId): Promise<Player[]>;
  /** The Player with this id, whoever's it is, or null. */
  byId(id: PlayerId): Promise<Player | null>;
  add(player: Player): Promise<void>;
  changeDetails(id: PlayerId, details: PlayerDetails): Promise<void>;
  /** Replaces the PIN's hash and clears any wrong-PIN count and lockout. */
  changePin(id: PlayerId, pinHash: string): Promise<void>;
};

/** Hashing PINs with a slow, salted hash, and checking one in constant time. */
export type Pins = {
  hash(pin: string): Promise<string>;
  matches(pin: string, pinHash: string): Promise<boolean>;
};
