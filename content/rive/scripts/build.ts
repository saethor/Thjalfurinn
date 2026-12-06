// `pnpm build:animations [exercise-id …]`: the local build (ADR 0022). Needs the Rive CLI and a Rive
// login (ADR 0013), so it never runs in CI. For each Exercise built from the Rig (all of them, or the
// ids given) it assembles the Rig and the Exercise into a temporary Rive project, builds a signed
// `build/<exercise-id>.<hash>.riv`, and points the Exercise's content entry at that key. Then it
// renders `build/contact-sheet.png` of every Exercise built from the Rig, for the owner to approve.
// Uploading the file to R2 is a separate, deliberate step after review.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { animationKey, anyAnimationKeyOf } from '../assembler/animation-key.ts';
import { writeContactSheet } from './contact-sheet.ts';
import { assemble, exerciseSource, exercisesBuiltFromTheRig, riveContent } from './sources.ts';

const output = join(riveContent, 'build');
const requested = process.argv.slice(2);
const exerciseIds = requested.length > 0 ? requested : exercisesBuiltFromTheRig();

mkdirSync(output, { recursive: true });
for (const exerciseId of exerciseIds) {
  const { rml, hash } = assemble(exerciseId);
  const name = `${exerciseId}.${hash}`;
  const project = mkdtempSync(join(tmpdir(), `rive-${exerciseId}-`));
  try {
    writeFileSync(join(project, 'rive.yaml'), `name: ${name}\nmain: Steini\n`);
    writeFileSync(join(project, `${exerciseId}.rml`), rml);
    execFileSync('rive', [project, '--publish', `--output-dir=${output}`], { stdio: 'inherit' });
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
  pointContentAt(exerciseId, animationKey(exerciseId, hash));
  console.log(`${exerciseId}: built build/${name}.riv, upload it to R2 as ${animationKey(exerciseId, hash)}`);
}

const contactSheet = join(output, 'contact-sheet.png');
await writeContactSheet(
  exercisesBuiltFromTheRig().map((exerciseId) => {
    const { hash } = assemble(exerciseId);
    return { exerciseId, riv: join(output, `${exerciseId}.${hash}.riv`), exercise: exerciseSource(exerciseId) };
  }),
  contactSheet,
);
console.log(`Contact sheet: ${contactSheet}`);

function pointContentAt(exerciseId: string, key: string): void {
  const entry = join(riveContent, '..', 'library', 'exercises', `${exerciseId}.ts`);
  const source = readFileSync(entry, 'utf8');
  const current = anyAnimationKeyOf(exerciseId);
  if (!current.test(source)) throw new Error(`${entry} has no animation key for ${exerciseId} to update`);
  writeFileSync(entry, source.replace(current, key));
}
