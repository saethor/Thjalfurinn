import type { PlayerId } from '@thjalfurinn/shared';
import { RunExerciseMissing } from '../domain/errors.ts';
import { awardRuns, type Run } from '../domain/game-rules.ts';
import { earnedByDay, type RunAward } from '../domain/standing.ts';
import type { ProgressAdapters, RecordedRun, ScoredExercise } from './progress-adapters.ts';

/**
 * Catch-up (ADR 0016): awards the Player's runs recorded since their last award, each once, in
 * recorded order, which is the order they share the Daily Cap in (ADR 0007). apps/api calls it
 * after recording a run, and every Progress read calls it first, so a step lost between the two
 * heals on the next call.
 */
export async function awardPendingRuns(adapters: ProgressAdapters, player: PlayerId): Promise<void> {
  const from = await adapters.awards.lastAwardedSequence(player);
  const pending = await adapters.sessionRuns.recordedAfter(player, from);
  if (pending.length === 0) return;

  const ids = [...new Set(pending.flatMap((run) => run.exercises.map((exercise) => exercise.exerciseId)))];
  const exercises = new Map((await adapters.exercises.byIds(ids)).map((exercise) => [exercise.id, exercise]));
  const earned = earnedByDay(await adapters.awards.ofPlayer(player));
  const awarded = awardRuns(
    pending.map((run) => withExercises(run, exercises)),
    earned,
  );

  const awards = pending.map((run, index): RunAward => {
    const award = awarded[index];
    if (award === undefined) throw new Error('awardRuns answers one award per run.');
    return {
      runId: run.id,
      sequence: run.sequence,
      day: award.day,
      points: new Map([...award.points].filter(([, points]) => points > 0)),
      dailyCapReached: award.dailyCapReached,
    };
  });
  // False when another catch-up got there first: it awarded the same runs, so there's nothing to do.
  await adapters.awards.add(player, from, awards);
}

function withExercises(run: RecordedRun, exercises: ReadonlyMap<string, ScoredExercise>): Run {
  return {
    startedAt: run.startedAt,
    timeZone: run.timeZone,
    intensity: run.intensity,
    exercises: run.exercises.map(({ exerciseId, plannedSeconds, doneSeconds }) => {
      const exercise = exercises.get(exerciseId);
      if (exercise === undefined) throw new RunExerciseMissing(run.id, exerciseId);
      return { plannedSeconds, doneSeconds, difficulty: exercise.difficulty, skills: exercise.skills };
    }),
  };
}
