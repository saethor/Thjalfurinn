import type { PlayerId } from '@thjalfurinn/shared';
import { type Difficulty, type NextDifficulty, openedByTraining, trainedDays } from '../domain/game-rules.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/** What the scoreboard and the device's locks need (ADR 0020). */
export type Scoreboard = {
  difficulties: {
    /** The highest open Difficulty: every one up to it is open. */
    open: Difficulty;
    trainedDays: number;
    /** The next locked Difficulty, or null when all are open. */
    next: NextDifficulty | null;
  };
};

/**
 * The Player's scoreboard, from all their recorded runs (ADR 0018): a run recorded before locking
 * shipped, or one that synced late, counts on its own Day. Awards any recorded runs first (ADR 0016).
 */
export async function scoreboard(adapters: ProgressAdapters, player: PlayerId): Promise<Scoreboard> {
  await awardPendingRuns(adapters, player);
  const days = trainedDays(await adapters.sessionRuns.recordedAfter(player, 0)).size;
  return { difficulties: { ...openedByTraining(days), trainedDays: days } };
}
