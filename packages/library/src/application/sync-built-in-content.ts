import { z } from 'zod';
import { type BuiltInContent, checkSessions } from '../domain/built-in-content.ts';
import { builtInContentSchema } from '../domain/content-schema.ts';
import { BuiltInContentMalformed, ExerciseRemovedFromContent } from '../domain/errors.ts';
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

  await adapters.builtInContent.replace(content);
}
