import { describe, expect, it } from 'vitest';
import type { AnimationFiles } from '../application/library-adapters.ts';

/**
 * The animations bucket's behaviour, held by the fake and by R2 alike. `storedKey` is a file the
 * bucket is known to hold: uploads are the owner's (ADR 0013), so the suite never writes one.
 */
export function describeAnimationFiles(
  name: string,
  make: () => AnimationFiles,
  { storedKey }: { storedKey: string },
): void {
  describe(name, () => {
    it('says a stored file exists, and one never uploaded doesn’t', async () => {
      const files = make();
      const neverUploaded = `exercises/never-uploaded.${Math.random().toString(16).slice(2, 10).padEnd(8, '0')}.riv`;

      expect(await files.exists(storedKey)).toBe(true);
      expect(await files.exists(neverUploaded)).toBe(false);
    });
  });
}
