// The contact sheet (ADR 0022): frame 0 and frames through the loop of every Exercise built from the
// Rig, side by side in one image, for the owner to approve a Rig or Move change with one look. It is
// rendered by @rive-app/canvas-lite in headless Chromium, the player the app uses, never by the Rive
// CLI's screenshot, which draws the Feather blur the app doesn't.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

import { parseRml, type RmlElement } from '../assembler/rml.ts';

/** An Exercise's built `.riv` and its assembled RML, which says how long its drill's loop is. */
export type BuiltExercise = { exerciseId: string; riv: string; rml: string };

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
        exercises.map(({ exerciseId, rml }) => ({
          id: exerciseId,
          file: `${exerciseId}.riv`,
          loopSeconds: drillLoopSeconds(exerciseId, rml),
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

/** The drill is every animation but the Rig's blink; the longest one sets the loop. */
function drillLoopSeconds(exerciseId: string, rml: string): number {
  const seconds = animationsIn(parseRml(rml))
    .filter((animation) => animation.attributes.get('name') !== 'Blink')
    .map((animation) => Number(animation.attributes.get('duration')) / Number(animation.attributes.get('fps') ?? 60));
  const longest = Math.max(0, ...seconds);
  if (!(longest > 0)) throw new Error(`${exerciseId} has no drill animation for its contact sheet`);
  return longest;
}

function animationsIn(element: RmlElement): RmlElement[] {
  const own = element.name === 'LinearAnimation' ? [element] : [];
  return [...own, ...element.children.flatMap(animationsIn)];
}
