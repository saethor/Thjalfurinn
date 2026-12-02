import type { ContractRouterClient } from '@orpc/contract';
import { useQuery } from '@tanstack/react-query';
import type { Contract } from '@thjalfurinn/contract';
import { orpc } from '../lib/orpc.ts';
import { timeZoneHere } from '../lib/time-zone.ts';

type Family = ContractRouterClient<Contract>;
type Player = Awaited<ReturnType<Family['family']['players']>>[number];
/** One Player's scoreboard and settings, as `progress.familyProgress` gives them. */
export type TheirProgress = Awaited<ReturnType<Family['progress']['familyProgress']>>[number];

/**
 * Every one of the Parent's Players' progress. The device's time zone says which week is this week;
 * every screen asks with the same input, so they share one cached answer.
 */
export const familyProgressQuery = () =>
  orpc.progress.familyProgress.queryOptions({ input: { timeZone: timeZoneHere() } });

/**
 * One of the Parent's Players with their progress, for a Player's settings screen: `loading` until
 * both reads are in, `not-theirs` when the Parent has no such Player. A failed read is thrown.
 */
export function usePlayerProgress(
  playerId: string,
): 'loading' | 'not-theirs' | { player: Player; progress: TheirProgress } {
  const players = useQuery(orpc.family.players.queryOptions());
  const progress = useQuery(familyProgressQuery());
  if (players.isPending || progress.isPending) return 'loading';
  if (players.isError) throw players.error;
  if (progress.isError) throw progress.error;
  const player = players.data.find((each) => each.id === playerId);
  const theirs = progress.data.find((each) => each.playerId === playerId);
  if (player === undefined || theirs === undefined) return 'not-theirs';
  return { player, progress: theirs };
}
