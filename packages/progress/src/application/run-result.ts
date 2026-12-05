import type { PlayerId } from '@thjalfurinn/shared';
import { RunNotFound } from '../domain/errors.ts';
import {
  type Day,
  type Difficulty,
  openedWith,
  type TrainingRun,
  weeklyGoalOf,
  weekMetWith,
} from '../domain/game-rules.ts';
import { type RunAward, type Standing, standingAfter } from '../domain/standing.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/**
 * What the scoring screen shows once a run is recorded: its award, where the Player stood before and
 * after it (ADR 0008), the Difficulty training opened with it, if any (ADR 0020), and the week it met,
 * by its Monday, if any. `pending` while another catch-up is still awarding it.
 */
export type RunResult =
  | { status: 'pending' }
  | {
      status: 'awarded';
      award: RunAward;
      before: Standing;
      after: Standing;
      opened: Difficulty | null;
      weekMet: Day | null;
    };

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
  const { before, run } = await runsUpTo(adapters, player, award);
  const goals = await adapters.weeklyGoals.changesOf(player);
  return {
    status: 'awarded',
    award,
    before: standingAfter(awards.slice(0, index)),
    after: standingAfter(awards.slice(0, index + 1)),
    // Judged against the Parent's setting now, not when the run was recorded.
    opened: openedWith(before, run, await adapters.openedUpTo.latest(player)),
    weekMet: weekMetWith(before, run, (monday) => weeklyGoalOf(goals, monday)),
  };
}

/**
 * The awarded run and the runs recorded before it. What a run opened and met is judged in recorded
 * order, like the Tier: against the runs recorded before this one, late or not.
 */
async function runsUpTo(
  adapters: ProgressAdapters,
  player: PlayerId,
  award: RunAward,
): Promise<{ before: TrainingRun[]; run: TrainingRun }> {
  const runs = await adapters.sessionRuns.recordedAfter(player, 0);
  const run = runs.find(({ id }) => id === award.runId);
  if (run === undefined) throw new Error('An awarded run is a recorded run.');
  return { before: runs.filter(({ sequence }) => sequence < award.sequence), run };
}
