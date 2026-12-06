// Reads the Rive sources for the build and the staleness check: the Rig in `rig/`, and every Exercise
// built from it in `<exercise-id>/<exercise-id>.rml` (ADR 0022). A folder that is still a Rive project
// of its own (it has a `rive.yaml`, like Rúlla until it moves onto the Rig) is not built from the Rig.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AssembledExercise, assembleExercise } from '../assembler/assemble.ts';

export const riveContent = fileURLToPath(new URL('..', import.meta.url));

export function exercisesBuiltFromTheRig(): string[] {
  return readdirSync(riveContent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'rig')
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(riveContent, id, `${id}.rml`)) && !existsSync(join(riveContent, id, 'rive.yaml')))
    .sort();
}

export function assemble(exerciseId: string): AssembledExercise {
  return assembleExercise({
    rig: readFileSync(join(riveContent, 'rig', 'rig.rml'), 'utf8'),
    exercise: readFileSync(join(riveContent, exerciseId, `${exerciseId}.rml`), 'utf8'),
  });
}

/** The R2 key of an Exercise's animation, versioned by the hash of its assembled source. */
export function animationKey(exerciseId: string, hash: string): string {
  return `exercises/${exerciseId}.${hash}.riv`;
}
