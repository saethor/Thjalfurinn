import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createBuiltWebApp } from './web-app.ts';

const parent = mkdtempSync(join(tmpdir(), 'thjalfurinn-web-'));
afterAll(() => rmSync(parent, { recursive: true, force: true }));
const dist = join(parent, 'dist');
mkdirSync(join(dist, 'assets'), { recursive: true });
writeFileSync(join(dist, 'index.html'), '<!doctype html>');
writeFileSync(join(dist, 'assets', 'index-1a2b.js'), 'console.log("shell")');
writeFileSync(join(parent, 'secret.txt'), 'not part of the build');

const webApp = createBuiltWebApp(dist);

describe('the built web app on disk', () => {
  it('serves a hashed asset as JavaScript, cached for good', async () => {
    const file = await webApp.file('/assets/index-1a2b.js');

    expect([file?.contentType, file?.cacheControl]).toEqual([
      'text/javascript; charset=utf-8',
      'public, max-age=31536000, immutable',
    ]);
  });

  it('serves index.html fresh on every load, so a deploy is picked up', async () => {
    const file = await webApp.file('/index.html');

    expect(file?.cacheControl).toBe('no-cache');
  });

  it.each(['/../secret.txt', '/%2e%2e/secret.txt', '/assets'])('serves nothing for %s', async (path) => {
    expect(await webApp.file(path)).toBeNull();
  });
});
