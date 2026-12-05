import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { client } from '../lib/orpc.ts';
import { timeZoneHere } from '../lib/time-zone.ts';
import { inTransaction, SCOREBOARD_STORE } from '../offline/device-database.ts';
import type { Scoreboard } from './locks.ts';

// The last `progress.scoreboard` answer per Player, kept on the device so the locks hold with no wifi
// (ADR 0020). Only this module touches the store.

function readKept(playerId: string): Promise<Scoreboard | null> {
  return inTransaction([SCOREBOARD_STORE], 'readonly', (transaction) => {
    const kept = transaction.objectStore(SCOREBOARD_STORE).get(playerId);
    // Only this module writes the store, so whatever is there is a Scoreboard.
    return () => (kept.result as Scoreboard | undefined) ?? null;
  });
}

function keep(playerId: string, scoreboard: Scoreboard): Promise<void> {
  return inTransaction([SCOREBOARD_STORE], 'readwrite', (transaction) => {
    transaction.objectStore(SCOREBOARD_STORE).put(scoreboard, playerId);
    return () => undefined;
  });
}

/**
 * The Player's scoreboard: the server's answer, kept on the device as it arrives, or with no answer
 * (no wifi, or the Parent's session ended) the last one kept here. Null when this device has never
 * had one for the Player: then only Byrjandi is open.
 */
export function scoreboardQuery(playerId: string) {
  return queryOptions({
    queryKey: ['scoreboard', playerId],
    queryFn: async (): Promise<Scoreboard | null> => {
      let answer: Scoreboard;
      try {
        answer = await client.progress.scoreboard({ timeZone: timeZoneHere() });
      } catch {
        return await readKept(playerId);
      }
      await keep(playerId, answer);
      return answer;
    },
    staleTime: 0,
    networkMode: 'always',
    retry: false,
  });
}

/** Asks for the Player's scoreboard again, as after the Outbox sent their runs. */
export async function refreshScoreboard(queryClient: QueryClient, playerId: string): Promise<void> {
  await queryClient.fetchQuery(scoreboardQuery(playerId));
}
