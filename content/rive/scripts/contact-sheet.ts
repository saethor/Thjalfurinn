// The contact sheet (ADR 0022): frame 0 and frames through the loop of every Exercise built from the
// Rig, side by side in one image, for the owner to approve a Rig or Move change with one look. It is
// rendered by @rive-app/canvas-lite in headless Chromium, the player the app uses, never by the Rive
// CLI's screenshot, which draws the Feather blur the app doesn't.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

import { parseRml } from '../assembler/rml.ts';

/** An Exercise's built `.riv` and its own RML, whose animations say how long its loop is. */
export type BuiltExercise = { exerciseId: string; riv: string; exercise: string };

const origin = 'https://contact-sheet.local';
const player = dirname(createRequire(import.meta.url).resolve('@rive-app/canvas-lite'));
const page = new URL('contact-sheet.html', import.meta.url);

export async function writeContactSheet(exercises: BuiltExercise[], output: string): Promise<void> {
  for (const { exerciseId, riv } of exercises) {
    if (!existsSync(riv)) throw new Error(`${riv} is missing: build ${exerciseId} before its contact sheet`);
  }
  const served: Record<string, { body: Buffer | string; contentType: string }> = {
    '/': { body: readFileSync(page), contentType: 'text/html' },
    '/rive.js': { body: readFileSync(join(player, 'rive.js')), contentType: 'text/javascript' },
    '/rive.wasm': { body: readFileSync(join(player, 'rive.wasm')), contentType: 'application/wasm' },
    '/exercises.json': {
      body: JSON.stringify(
        exercises.map(({ exerciseId, exercise }) => ({
          id: exerciseId,
          file: `${exerciseId}.riv`,
          loopSeconds: loopSecondsOf(exerciseId, exercise),
        })),
      ),
      contentType: 'application/json',
    },
  };
  for (const { exerciseId, riv } of exercises) {
    served[`/riv/${exerciseId}.riv`] = { body: readFileSync(riv), contentType: 'application/octet-stream' };
  }

  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ deviceScaleFactor: 1 });
    const errors: string[] = [];
    tab.on('pageerror', (error) => errors.push(error.message));
    await tab.route(`${origin}/**`, (route) => {
      const file = served[new URL(route.request().url()).pathname];
      return file === undefined ? route.fulfill({ status: 404 }) : route.fulfill({ status: 200, ...file });
    });
    await tab.goto(`${origin}/`);
    await tab.evaluate('window.contactSheet');
    if (errors.length > 0) throw new Error(`The contact sheet failed: ${errors.join('; ')}`);
    await tab.locator('#sheet').screenshot({ path: output });
  } finally {
    await browser.close();
  }
}

/** The longest of the Exercise's own animations sets the loop; the Rig's blink plays beside it. */
function loopSecondsOf(exerciseId: string, exercise: string): number {
  const seconds = parseRml(exercise)
    .children.filter((element) => element.name === 'LinearAnimation')
    .map((animation) => Number(animation.attributes.get('duration')) / Number(animation.attributes.get('fps') ?? 60));
  const longest = Math.max(0, ...seconds);
  if (!(longest > 0)) throw new Error(`${exerciseId} has no animation of its own for its contact sheet`);
  return longest;
}
