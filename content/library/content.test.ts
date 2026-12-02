import { syncBuiltInContent } from '@thjalfurinn/library/content';
import { createLibraryFakes } from '@thjalfurinn/library/testing';
import { expect, it } from 'vitest';
import { builtInContent } from './index.ts';

// The schema check `pnpm check` runs on these files: the same sync a deploy runs.
it('syncs into an empty library', async () => {
  await expect(syncBuiltInContent(createLibraryFakes(), builtInContent)).resolves.toBeUndefined();
});
