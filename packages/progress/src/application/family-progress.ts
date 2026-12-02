import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { type OpenedUpTo, unlockThresholds } from '../domain/game-rules.ts';
import type { ProgressAdapters } from './progress-adapters.ts';
import { type Earned, progressOf, type Scoreboard, type WeeklyGoalSetting } from './scoreboard.ts';

/** One of the Parent's Players, on the Parent home: their scoreboard as they see it, and their settings. */
export type PlayerProgress = Scoreboard & {
  playerId: PlayerId;
  settings: {
    /** This week's goal, the goal now, and a raise waiting for next Monday or null. */
    weeklyGoal: WeeklyGoalSetting & { thisWeek: number };
    /** The Parent's "opened up to" setting (ADR 0019). */
    openedUpTo: OpenedUpTo;
    /** What training alone has opened, whatever the Parent's setting. */
    earned: Earned;
    /** The Trained Days that open each Difficulty above Byrjandi. */
    thresholds: { intermediate: number; advanced: number };
  };
};

/**
 * Every one of the Parent's Players' scoreboards and settings, in `family`'s order (oldest first).
 * "This week" is the week of today in the Parent device's `timeZone`. Only the Parent's own Players
 * are read: the ids come from `family`, never from the caller.
 */
export async function familyProgress(
  adapters: ProgressAdapters,
  parent: ParentId,
  timeZone: string,
): Promise<PlayerProgress[]> {
  const players = await adapters.players.ofParent(parent);
  return await Promise.all(
    players.map(async (playerId) => {
      const { scoreboard, earned, weeklyGoal, openedUpTo } = await progressOf(adapters, playerId, timeZone);
      return {
        playerId,
        ...scoreboard,
        settings: {
          weeklyGoal: { thisWeek: scoreboard.week.goal, ...weeklyGoal },
          openedUpTo,
          earned,
          thresholds: unlockThresholds(),
        },
      };
    }),
  );
}
