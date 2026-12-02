import type { PlayerId } from '@thjalfurinn/shared';
import type { SessionRun } from '../domain/session-run.ts';
import type { OwnTrainingAdapters } from './training-adapters.ts';

/** What `progress` reads about a Session Run: its facts and its place in the recorded order. */
export type PublishedSessionRun = SessionRun & { sequence: number };

/**
 * Published reader: the Player's Session Runs recorded after the recorded sequence `sequence`, in
 * recorded order. `progress` awards them from it (ADR 0016).
 */
export async function sessionRunsRecordedAfter(
  adapters: OwnTrainingAdapters,
  player: PlayerId,
  sequence: number,
): Promise<PublishedSessionRun[]> {
  const runs = await adapters.sessionRuns.ofPlayerRecordedAfter(player, sequence);
  return runs.map(({ parent: _parent, ...run }) => run);
}
