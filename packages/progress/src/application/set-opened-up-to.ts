import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import type { OpenedUpTo } from '../domain/game-rules.ts';
import type { ProgressAdapters } from './progress-adapters.ts';
import { checkTheirPlayer } from './their-player.ts';

/**
 * The Parent opens the Player's Difficulties up to `openedUpTo` (ADR 0019), from now on. Stored as
 * given: a setting below what training earned closes nothing, because open Difficulties are the
 * higher of the two. Another family's Player is `NotYourPlayer`.
 */
export async function setOpenedUpTo(
  adapters: ProgressAdapters,
  parent: ParentId,
  player: PlayerId,
  openedUpTo: OpenedUpTo,
): Promise<void> {
  await checkTheirPlayer(adapters, parent, player);
  await adapters.openedUpTo.add(player, openedUpTo, adapters.clock.now());
}
