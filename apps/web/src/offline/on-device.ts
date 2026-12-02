import { createORPCClient, ORPCError } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { type ContractRouterClient, inferRPCMethodFromContractRouter } from '@orpc/contract';
import { queryOptions } from '@tanstack/react-query';
import { type Contract, contract } from '@thjalfurinn/contract';
import { preloadAnimation } from '../session-run/animations.ts';
import { DEVICE_CACHE, LIBRARY_CACHE } from './caches.ts';
import { fetchOrCouldNotReach } from './could-not-reach.ts';

// The contract's answers as the service worker keeps them on the device: the same requests the app
// sends (`lib/orpc.ts`), looked up in the cache the service worker answers from with no wifi.

/** A kept answer, or the network's answer put in the cache first, so it's kept once this returns. */
async function keepInLibraryCache(request: Request): Promise<Response> {
  // Without Cache Storage (plain http off localhost) nothing can be kept: the network answers.
  if (!('caches' in window)) return fetchOrCouldNotReach(request);
  const cache = await caches.open(LIBRARY_CACHE);
  const kept = await cache.match(request);
  if (kept !== undefined) return kept;
  const response = await fetchOrCouldNotReach(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

const onDevice: ContractRouterClient<Contract> = createORPCClient(
  new RPCLink({
    url: `${window.location.origin}/rpc`,
    method: inferRPCMethodFromContractRouter(contract),
    fetch: keepInLibraryCache,
  }),
);

/** An Exercise's animation couldn't be kept on the device, so the run could break halfway with no wifi. */
export class AnimationNotOnDevice extends Error {
  constructor(cause: unknown) {
    super("An Exercise's animation couldn't be kept on the device.", { cause });
    this.name = 'AnimationNotOnDevice';
  }
}

/**
 * The Session and its Exercises, once they are kept on the device for a run with no wifi, with
 * every animation kept and loaded too. Start waits for it ("Hleð…"); while an animation can't be
 * fetched it stays disabled, needing a connection. Only an Exercise with no animation shows the
 * placeholder figure.
 */
export function sessionOnDeviceQuery(sessionId: string) {
  return queryOptions({
    queryKey: ['on-device', 'library.session', sessionId],
    queryFn: async () => {
      const session = await onDevice.library.session({ sessionId });
      const urls = new Set(session.exercises.flatMap(({ animation }) => (animation === null ? [] : [animation.url])));
      try {
        await Promise.all([...urls].map(preloadAnimation));
      } catch (error) {
        throw new AnimationNotOnDevice(error);
      }
      return session;
    },
  });
}

/** The device cache's answer to the request, or a 404 when it has none. */
async function keptInDeviceCache(request: Request): Promise<Response> {
  const kept = 'caches' in window ? await (await caches.open(DEVICE_CACHE)).match(request) : undefined;
  return kept ?? new Response(null, { status: 404 });
}

const lastAnswers: ContractRouterClient<Contract> = createORPCClient(
  new RPCLink({
    url: `${window.location.origin}/rpc`,
    method: inferRPCMethodFromContractRouter(contract),
    fetch: keptInDeviceCache,
  }),
);

/**
 * The last answer to `family.device` the device kept, which outlives the Parent's session: where
 * a Device goes once nobody is signed in on it, and whose Player Mode home it shows then (story 88).
 * Null when none is kept.
 */
export const lastDeviceQuery = queryOptions({
  queryKey: ['on-device', 'family.device'],
  queryFn: async () => {
    try {
      return await lastAnswers.family.device();
    } catch (error) {
      if (error instanceof ORPCError && error.status === 404) return null;
      throw error;
    }
  },
  staleTime: 0,
  networkMode: 'always',
});

/** Forgets which Player this device was in Player Mode for, once no Parent is signed in on it. */
export async function forgetDeviceMode(): Promise<void> {
  if ('caches' in window) await caches.delete(DEVICE_CACHE);
}
