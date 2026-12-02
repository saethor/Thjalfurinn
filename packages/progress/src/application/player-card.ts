import type { PlayerId } from '@thjalfurinn/shared';
import { type Standing, standingAfter } from '../domain/standing.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/** Where the Player stands now, for their Player Card. Awards any recorded runs first (ADR 0008). */
export async function playerCard(adapters: ProgressAdapters, player: PlayerId): Promise<Standing> {
  await awardPendingRuns(adapters, player);
  return standingAfter(await adapters.awards.ofPlayer(player));
}
