import wasmUrl from '@rive-app/canvas-lite/rive.wasm?url';
import { RiveFile, RuntimeLoader } from '@rive-app/react-canvas-lite';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { ANIMATIONS_CACHE } from '../offline/caches.ts';
import { fetchOrCouldNotReach } from '../offline/could-not-reach.ts';

// The Exercises' Rive animations (ADR 0002, ADR 0013, ADR 0022). The runtime's WASM is served with the
// app, so the service worker precaches it, and never from Rive's CDN, which a run with no wifi can't
// reach.
RuntimeLoader.setWasmUrl(wasmUrl);
RuntimeLoader.setWasmFallbackUrl(null);

/**
 * An Exercise's `.riv`, kept on the device first. Versioned by the hash in its name (ADR 0022), so a
 * kept one is never asked for again. Fetched with CORS from the animations bucket, so the bytes can be
 * read.
 */
async function keepAnimation(url: string): Promise<Response> {
  const request = new Request(url, { mode: 'cors' });
  if (!('caches' in window)) return fetchOrCouldNotReach(request);
  const cache = await caches.open(ANIMATIONS_CACHE);
  const kept = await cache.match(request);
  if (kept !== undefined) return kept;
  const response = await fetchOrCouldNotReach(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function load(url: string): Promise<RiveFile> {
  const response = await keepAnimation(url);
  if (!response.ok) throw new Error(`The animation ${url} answered ${response.status}.`);
  const file = new RiveFile({ buffer: await response.arrayBuffer() });
  await file.init();
  // A RiveFile holds no reference for whoever made it, so the last canvas to let go would destroy
  // it. This one is held for the page's life: the start screen's stills and the run share it.
  file.getInstance();
  return file;
}

const loaded = new Map<string, Promise<RiveFile>>();

/**
 * The animation at `url`, kept on the device and read, ready for any canvas to play. Loaded once
 * per page; a failure is forgotten, so the next ask tries again.
 */
export function preloadAnimation(url: string): Promise<RiveFile> {
  const known = loaded.get(url);
  if (known !== undefined) return known;
  const loading = load(url);
  loaded.set(url, loading);
  loading.catch(() => loaded.delete(url));
  return loading;
}

function animationQuery(url: string) {
  return queryOptions({
    queryKey: ['animation', url],
    queryFn: () => preloadAnimation(url),
    staleTime: Number.POSITIVE_INFINITY,
    // A RiveFile isn't data to compare: it's kept as it is.
    structuralSharing: false,
    networkMode: 'always',
    retry: false,
  });
}

/**
 * An Exercise's animation, ready to play. Null while it loads, when the Exercise has none, or when it
 * couldn't be loaded: the figure shows DESIGN.md's placeholder then.
 */
export function useAnimationFile(animation: { url: string } | null): RiveFile | null {
  const { data } = useQuery({ ...animationQuery(animation?.url ?? ''), enabled: animation !== null });
  return animation === null ? null : (data ?? null);
}
