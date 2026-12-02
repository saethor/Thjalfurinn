import { syncBuiltInContent } from '@thjalfurinn/library/content';
import { createLibraryFakes } from '@thjalfurinn/library/testing';
import { expect, it } from 'vitest';
import { builtInContent } from './index.ts';

// The schema check `pnpm check` runs on these files: the same sync a deploy runs. Whether each
// animation is in R2 is the deploy's question (ADR 0015), so the fake bucket holds every key here.
it('syncs into an empty library', async () => {
  const animationKeys = builtInContent.exercises.flatMap((exercise) =>
    exercise.animation === null ? [] : [exercise.animation.key],
  );

  await expect(syncBuiltInContent(createLibraryFakes({ animationKeys }), builtInContent)).resolves.toBeUndefined();
});
