import type { PlayerId } from '@thjalfurinn/shared';
import { RunNotFound } from '../domain/errors.ts';
import { type RunAward, type Standing, standingAfter } from '../domain/standing.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/**
 * What the scoring screen shows once a run is recorded: its award, and where the Player stood
 * before and after it (ADR 0008). `pending` while another catch-up is still awarding it.
 */
export type RunResult =
  | { status: 'pending' }
  | { status: 'awarded'; award: RunAward; before: Standing; after: Standing };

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
  };
}
