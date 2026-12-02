import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { NotYourPlayer } from '../domain/errors.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/** Throws `NotYourPlayer` unless the Player is one of the Parent's, as `family` says. */
export async function checkTheirPlayer(
  adapters: Pick<ProgressAdapters, 'players'>,
  parent: ParentId,
  player: PlayerId,
): Promise<void> {
  if (!(await adapters.players.ofParent(parent)).includes(player)) throw new NotYourPlayer(player);
}
