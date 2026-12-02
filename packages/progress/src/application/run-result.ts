import type { PlayerId } from '@thjalfurinn/shared';
import { RunNotFound } from '../domain/errors.ts';
import { type Difficulty, openedWith } from '../domain/game-rules.ts';
import { type RunAward, type Standing, standingAfter } from '../domain/standing.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/**
 * What the scoring screen shows once a run is recorded: its award, where the Player stood before and
 * after it (ADR 0008), and the Difficulty training opened with it, if any (ADR 0020). `pending` while
 * another catch-up is still awarding it.
 */
export type RunResult =
  | { status: 'pending' }
  | { status: 'awarded'; award: RunAward; before: Standing; after: Standing; opened: Difficulty | null };

/** The result of one of the Player's own runs. Any other run is `RunNotFound`. */
export async function runResult(adapters: ProgressAdapters, player: PlayerId, runId: string): Promise<RunResult> {
  await awardPendingRuns(adapters, player);
  const awards = await adapters.awards.ofPlayer(player);
  const index = awards.findIndex((award) => award.runId === runId);
  const award = awards[index];
  if (award === undefined) {
    const from = await adapters.awards.lastAwardedSequence(player);
    const pending = await adapters.sessionRuns.recordedAfter(player, from);
    if (pending.some((run) => run.id === runId)) return { status: 'pending' };
    throw new RunNotFound(runId);
  }
  return {
    status: 'awarded',
    award,
    before: standingAfter(awards.slice(0, index)),
    after: standingAfter(awards.slice(0, index + 1)),
    opened: await openedByRun(adapters, player, award),
  };
}

/** Judged in recorded order, like the Tier: against the runs recorded before this one, late or not. */
async function openedByRun(adapters: ProgressAdapters, player: PlayerId, award: RunAward): Promise<Difficulty | null> {
  const runs = await adapters.sessionRuns.recordedAfter(player, 0);
  const run = runs.find(({ id }) => id === award.runId);
  if (run === undefined) throw new Error('An awarded run is a recorded run.');
  return openedWith(
    runs.filter(({ sequence }) => sequence < award.sequence),
    run,
  );
}
