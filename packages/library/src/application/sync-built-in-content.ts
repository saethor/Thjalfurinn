import { z } from 'zod';
import { type BuiltInContent, checkABeginnerSession, checkSessions } from '../domain/built-in-content.ts';
import { builtInContentSchema } from '../domain/content-schema.ts';
import { AnimationMissing, BuiltInContentMalformed, ExerciseRemovedFromContent } from '../domain/errors.ts';
import type { LibraryAdapters } from './library-adapters.ts';

/**
 * The content sync (ADR 0015): writes `content/library/` into the library, or throws and writes
 * nothing. Railway's pre-deploy runs it after the migrations, so a throw fails the deploy.
 */
export async function syncBuiltInContent(adapters: LibraryAdapters, content: BuiltInContent): Promise<void> {
  const parsed = builtInContentSchema.safeParse(content);
  if (!parsed.success) throw new BuiltInContentMalformed(z.prettifyError(parsed.error));
  checkSessions(content);

  const inFiles = new Set(content.exercises.map((exercise) => exercise.id));
  const removed = (await adapters.builtInContent.storedExerciseIds()).find((id) => !inFiles.has(id));
  if (removed !== undefined) throw new ExerciseRemovedFromContent(removed);

  for (const exercise of content.exercises) {
    if (exercise.animation !== null && !(await adapters.animationFiles.exists(exercise.animation.key))) {
      throw new AnimationMissing(exercise.id, exercise.animation.key);
    }
  }

  checkABeginnerSession(content);

  await adapters.builtInContent.replace(content);
}
