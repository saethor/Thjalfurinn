import type { DeviceId, ParentId, PlayerId } from '@thjalfurinn/shared';
import { PinLocked, WrongPin } from '../domain/errors.ts';
import { afterWrongPin, checkPin, LOCKOUT_SECONDS, lockedFor, PIN_TRIES, type Player } from '../domain/player.ts';
import type { FamilyAdapters } from './family-adapters.ts';
import { playerOf } from './players.ts';

/** Which mode a device is in: its Parent's, or Player Mode for one of their Players. */
export type DeviceMode = { mode: 'parent'; isAdmin: boolean } | { mode: 'player'; player: Player };

/** The mode of the device a request comes from, from what its sign-in holds. */
export async function deviceMode(
  adapters: FamilyAdapters,
  { parent, activePlayer, isAdmin }: { parent: ParentId; activePlayer: PlayerId | null; isAdmin: boolean },
): Promise<DeviceMode> {
  if (activePlayer === null) return { mode: 'parent', isAdmin };
  return { mode: 'player', player: await playerOf(adapters, parent, activePlayer) };
}

/**
 * A Player types their PIN to put the device into Player Mode, from the Parent home or as Switch
 * Player (ADR 0011). Every attempt is counted as wrong before the PIN is checked, so attempts made
 * at once can't get past the lockout; a right PIN then clears the count.
 */
export async function enterPlayerMode(
  adapters: FamilyAdapters,
  { parent, device }: { parent: ParentId; device: DeviceId },
  playerId: PlayerId,
  pin: string,
): Promise<void> {
  const checked = checkPin(pin);
  const player = await playerOf(adapters, parent, playerId);
  const wait = lockedFor(player, adapters.clock.now());
  if (wait > 0) throw new PinLocked(wait);

  const counted = afterWrongPin(player, adapters.clock.now());
  // Another attempt was counted first: start again from the count it left.
  if (!(await adapters.players.countPinAttempt(player.id, player, counted))) {
    return await enterPlayerMode(adapters, { parent, device }, playerId, pin);
  }

  if (await adapters.pins.matches(checked, player.pinHash)) {
    await adapters.players.clearWrongPins(player.id);
    await adapters.devices.enterPlayerMode(device, player.id);
    return;
  }
  if (counted.lockedUntil !== null) throw new PinLocked(LOCKOUT_SECONDS);
  throw new WrongPin(PIN_TRIES - counted.wrongPins);
}
