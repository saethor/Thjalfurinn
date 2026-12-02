import type { Clock, DeviceId, Ids, ParentId, PlayerId } from '@thjalfurinn/shared';
import type { Player, PlayerDetails, WrongPins } from '../domain/player.ts';

/** Every port the Family context needs. main.ts passes the real adapters, tests the fakes from `./testing`. */
export type FamilyAdapters = {
  players: Players;
  pins: Pins;
  devices: Devices;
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
  /**
   * Counts one PIN attempt as wrong before the PIN is checked, so attempts made at once can't
   * share one count: changes the Player's wrong PINs to `to` only if they are still `from`, and
   * says whether it did.
   */
  countPinAttempt(id: PlayerId, from: WrongPins, to: WrongPins): Promise<boolean>;
  /** Clears the wrong-PIN count and any lockout, after a right PIN. */
  clearWrongPins(id: PlayerId): Promise<void>;
};

/** The devices a Parent is signed in on. Player Mode is held on one device's sign-in (ADR 0004). */
export type Devices = {
  /** Puts the device into Player Mode for the Player, or switches it to them. */
  enterPlayerMode(device: DeviceId, player: PlayerId): Promise<void>;
};

/** Hashing PINs with a slow, salted hash, and checking one in constant time. */
export type Pins = {
  hash(pin: string): Promise<string>;
  matches(pin: string, pinHash: string): Promise<boolean>;
};
