import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { NotYourPlayer } from '../domain/errors.ts';
import { dayOf } from '../domain/game-rules.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/**
 * A Parent sets one of their Players' Weekly Goal. Any of the Player's Parents may, and the latest
 * change wins. The change is kept with the Day it was made on in the Parent device's `timeZone`, which
 * puts it in a week. Another family's Player is `NotYourPlayer`.
 */
export async function setWeeklyGoal(
  adapters: ProgressAdapters,
  parent: ParentId,
  { playerId, goal, timeZone }: { playerId: PlayerId; goal: number; timeZone: string },
): Promise<void> {
  if (!(await adapters.players.ofParent(parent)).includes(playerId)) throw new NotYourPlayer(playerId);
  const at = adapters.clock.now();
  await adapters.weeklyGoals.add(playerId, { goal, at, day: dayOf({ startedAt: at, timeZone }) });
}
