import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { type ContractRouterClient, inferRPCMethodFromContractRouter } from '@orpc/contract';
import { queryOptions } from '@tanstack/react-query';
import { type Contract, contract } from '@thjalfurinn/contract';
import { DEVICE_CACHE, LIBRARY_CACHE } from './caches.ts';

// The contract's answers as the service worker keeps them on the device: the same requests the app
// sends (`lib/orpc.ts`), looked up in the cache the service worker answers from with no wifi.

/** A kept answer, or the network's answer put in the cache first, so it's kept once this returns. */
async function keepInLibraryCache(request: Request): Promise<Response> {
  // Without Cache Storage (plain http off localhost) nothing can be kept: the network answers.
  if (!('caches' in window)) return fetch(request);
  const cache = await caches.open(LIBRARY_CACHE);
  const kept = await cache.match(request);
  if (kept !== undefined) return kept;
  await cache.add(request);
  return (await cache.match(request)) ?? fetch(request);
}

const onDevice: ContractRouterClient<Contract> = createORPCClient(
  new RPCLink({
    url: `${window.location.origin}/rpc`,
    method: inferRPCMethodFromContractRouter(contract),
    fetch: keepInLibraryCache,
  }),
);

/**
 * The Session and its Exercises, once they are kept on the device for a run with no wifi. Start
 * waits for it ("Hleð…").
 */
export function sessionOnDeviceQuery(sessionId: string) {
  return queryOptions({
    queryKey: ['on-device', 'library.session', sessionId],
    queryFn: () => onDevice.library.session({ sessionId }),
  });
}

/** Forgets which Player this device was in Player Mode for, once no Parent is signed in on it. */
export async function forgetDeviceMode(): Promise<void> {
  if ('caches' in window) await caches.delete(DEVICE_CACHE);
}
