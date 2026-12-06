// `pnpm check:animations`, a step of `pnpm check`: every Exercise built from the Rig must point at the
// `.riv` of its current source. It assembles each one (no Rive CLI needed) and fails, naming the
// Exercise and the key it expects, when the content entry carries another hash. The fix is
// `pnpm build:animations`, then uploading the new file (ADR 0022).

import { builtInContent } from '@thjalfurinn/library-content';
import { animationKey } from '../assembler/animation-key.ts';
import { assemble, exercisesBuiltFromTheRig } from './sources.ts';

const stale = exercisesBuiltFromTheRig().flatMap((exerciseId) => {
  const expected = animationKey(exerciseId, assemble(exerciseId).hash);
  const actual = builtInContent.exercises.find((exercise) => exercise.id === exerciseId)?.animation?.key;
  return actual === expected ? [] : [`${exerciseId}: expected ${expected}, content has ${actual ?? 'no animation'}`];
});

if (stale.length > 0) {
  console.error('Stale Exercise animations. Run `pnpm build:animations`, then upload the new files:');
  for (const line of stale) console.error(`  ${line}`);
  process.exit(1);
}
