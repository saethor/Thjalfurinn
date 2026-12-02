import { queryOptions } from '@tanstack/react-query';
import type { Difficulty } from '../i18n/difficulty-names.ts';
import { inTransaction, SEEN_STORE } from '../offline/device-database.ts';
import { seenAfter } from './new-sessions.ts';

// The highest open Difficulty each Player has seen on this device, which the "Nýtt" tags follow.
// Only this module touches the store.

function readSeen(playerId: string): Promise<Difficulty | null> {
  return inTransaction([SEEN_STORE], 'readonly', (transaction) => {
    const kept = transaction.objectStore(SEEN_STORE).get(playerId);
    // Only this module writes the store, so whatever is there is a Difficulty.
    return () => (kept.result as Difficulty | undefined) ?? null;
  });
}

/** The Player has looked at `open` (the home, or the unlock takeover): what they've seen moves up to it. */
export function markSeen(playerId: string, open: Difficulty): Promise<void> {
  return inTransaction([SEEN_STORE], 'readwrite', (transaction) => {
    const store = transaction.objectStore(SEEN_STORE);
    const kept = store.get(playerId);
    kept.onsuccess = () => {
      store.put(seenAfter((kept.result as Difficulty | undefined) ?? null, open), playerId);
    };
    return () => undefined;
  });
}

/**
 * The highest open Difficulty the Player had seen when the home opened, or null when this device has
 * shown them none. Read once per visit: marking it seen during the visit leaves the "Nýtt" tags up
 * until the Player comes back.
 */
export function seenDifficultyQuery(playerId: string) {
  return queryOptions({
    queryKey: ['seen-difficulty', playerId],
    queryFn: () => readSeen(playerId),
    staleTime: 0,
    gcTime: 0,
    networkMode: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
