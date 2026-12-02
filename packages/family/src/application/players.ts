import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { ConsentMissing, NameTaken, NotYourPlayer } from '../domain/errors.ts';
import { checkDetails, checkPin, nameIsTaken, type Player, type PlayerDetails } from '../domain/player.ts';
import type { FamilyAdapters } from './family-adapters.ts';

export type NewPlayer = PlayerDetails & { pin: string; consent: boolean };

/** A Parent creates a Player, giving Consent for the Player's data (ADR 0017). */
export async function createPlayer(adapters: FamilyAdapters, parent: ParentId, input: NewPlayer): Promise<Player> {
  if (input.consent !== true) throw new ConsentMissing();
  const details = checkDetails(input);
  const pin = checkPin(input.pin);
  if (nameIsTaken(details.name, await adapters.players.ofParent(parent))) throw new NameTaken();

  const player: Player = {
    id: adapters.ids.next(),
    parent,
    ...details,
    pinHash: await adapters.pins.hash(pin),
    consentedAt: adapters.clock.now(),
    wrongPins: 0,
    lockedUntil: null,
  };
  await adapters.players.add(player);
  return player;
}

/** A Parent changes one of their Players' name and shirt number. */
export async function updatePlayer(
  adapters: FamilyAdapters,
  parent: ParentId,
  playerId: PlayerId,
  input: PlayerDetails,
): Promise<Player> {
  const details = checkDetails(input);
  const player = await playerOf(adapters, parent, playerId);
  const siblings = (await adapters.players.ofParent(parent)).filter((each) => each.id !== player.id);
  if (nameIsTaken(details.name, siblings)) throw new NameTaken();

  await adapters.players.changeDetails(player.id, details);
  return { ...player, ...details };
}

/** A Parent sets a new PIN for one of their Players, without seeing the old one. It clears any lockout. */
export async function setPin(
  adapters: FamilyAdapters,
  parent: ParentId,
  playerId: PlayerId,
  pin: string,
): Promise<void> {
  const checked = checkPin(pin);
  const player = await playerOf(adapters, parent, playerId);
  await adapters.players.changePin(player.id, await adapters.pins.hash(checked));
}

/** The Parent's Player with this id. Another family's Player and a missing one are both `NotYourPlayer`. */
export async function playerOf(adapters: FamilyAdapters, parent: ParentId, playerId: PlayerId): Promise<Player> {
  const player = await adapters.players.byId(playerId);
  if (player === null || player.parent !== parent) throw new NotYourPlayer(playerId);
  return player;
}

/**
 * Published reader: the ids of the Parent's Players, oldest first. `training` checks a Session
 * Run's Player against it (ADR 0016).
 */
export async function playersOfParent(
  adapters: Pick<FamilyAdapters, 'players'>,
  parent: ParentId,
): Promise<PlayerId[]> {
  const players = await adapters.players.ofParent(parent);
  return players.map((player) => player.id);
}
