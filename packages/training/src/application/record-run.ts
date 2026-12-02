import type { Intensity, ParentId, PlayerId } from '@thjalfurinn/shared';
import { NotYourPlayer, RunIdTaken, UnknownExercise } from '../domain/errors.ts';
import { checkSessionRun, type SessionRun } from '../domain/session-run.ts';
import type { TrainingAdapters } from './training-adapters.ts';

/**
 * Records a finished Session Run for any of the Parent's Players (ADR 0012), once: the same id sent
 * again under the same Parent changes nothing and succeeds, so the device can retry freely.
 */
export async function recordRun(adapters: TrainingAdapters, parent: ParentId, input: SessionRun): Promise<string> {
  const run = checkSessionRun(input);
  if (!(await adapters.players.ofParent(parent)).includes(run.player)) throw new NotYourPlayer(run.player);

  const ids = [...new Set(run.exercises.map((exercise) => exercise.exerciseId))];
  const existing = new Set(await adapters.exercises.existing(ids));
  const unknown = ids.find((id) => !existing.has(id));
  if (unknown !== undefined) throw new UnknownExercise(unknown);

  const recordedUnder = await adapters.sessionRuns.recordOnce(run, parent);
  if (recordedUnder !== parent) throw new RunIdTaken(run.id);
  return run.id;
}

/** The Intensity the start screen starts on before a Player's first run: Miðlungs. */
const FIRST_INTENSITY: Intensity = 'medium';

/** The Intensity of the Player's most recent run by start instant, or Miðlungs before their first. */
export async function lastIntensity(adapters: TrainingAdapters, player: PlayerId): Promise<Intensity> {
  const latest = await adapters.sessionRuns.latestStartedBy(player);
  return latest?.intensity ?? FIRST_INTENSITY;
}
