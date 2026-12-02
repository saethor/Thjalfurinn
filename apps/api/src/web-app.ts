import { readFile, stat } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { getMimeType } from 'hono/utils/mime';
import type { WebApp } from './adapters.ts';

/** The real `webApp` adapter: apps/web's build output on disk (`pnpm build`). */
export function createBuiltWebApp(directory: string): WebApp {
  const root = resolve(directory);
  return {
    async file(path) {
      const location = locate(root, path);
      if (location === null) return null;
      if (!(await isFile(location))) return null;
      return {
        body: new Uint8Array(await readFile(location)),
        contentType: getMimeType(location) ?? 'application/octet-stream',
        cacheControl: cacheControlFor(path),
      };
    },
  };
}

/** Where a URL path is on disk, or null when it is malformed or points outside the build. */
function locate(root: string, path: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  const location = resolve(join(root, decoded));
  return location.startsWith(root + sep) ? location : null;
}

// Vite names everything under /assets by its content hash, so it never changes. Everything else
// (index.html, the service worker) is asked for again on every load, so a deploy is picked up.
function cacheControlFor(path: string): string {
  return path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}

async function isFile(location: string): Promise<boolean> {
  try {
    return (await stat(location)).isFile();
  } catch {
    return false;
  }
}
