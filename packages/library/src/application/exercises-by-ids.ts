import type { Skill } from '@thjalfurinn/shared';
import type { Difficulty, ExerciseId } from '../domain/exercise.ts';
import type { LibraryAdapters } from './library-adapters.ts';

/** What `training` and `progress` read about an Exercise: enough to check and score a Session Run. */
export type PublishedExercise = {
  id: ExerciseId;
  difficulty: Difficulty;
  skills: Skill[];
  retired: boolean;
};

/**
 * Published reader: the Exercises with these ids, Retired ones included, since a run may predate
 * the retirement (ADR 0009). An id that never existed is left out.
 */
export async function exercisesByIds(
  adapters: LibraryAdapters,
  ids: readonly ExerciseId[],
): Promise<PublishedExercise[]> {
  const exercises = await adapters.exercises.byIds(ids);
  return exercises.map(({ id, difficulty, skills, retired }) => ({ id, difficulty, skills, retired }));
}
