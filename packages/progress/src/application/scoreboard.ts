import type { PlayerId } from '@thjalfurinn/shared';
import {
  type Day,
  DEFAULT_WEEKLY_GOAL,
  type Difficulty,
  dayOf,
  isWeekMet,
  mondayOf,
  type NextDifficulty,
  openedByTraining,
  trainedDays,
  trainedDaysByWeek,
  weeksMet,
} from '../domain/game-rules.ts';
import { awardPendingRuns } from './award-pending-runs.ts';
import type { ProgressAdapters } from './progress-adapters.ts';

/** What the scoreboard and the device's locks need (ADR 0020). */
export type Scoreboard = {
  /** This week: the week of today in the device's time zone. */
  week: {
    monday: Day;
    /** This week's Trained Days, earliest first. */
    trainedDays: Day[];
    goal: number;
    met: boolean;
  };
  /** The weeks met, all-time. */
  weeksMet: number;
  difficulties: {
    /** The highest open Difficulty: every one up to it is open. */
    open: Difficulty;
    trainedDays: number;
    /** The next locked Difficulty, or null when all are open. */
    next: NextDifficulty | null;
  };
};

/** What training alone has opened: the Parent's setting plays no part (ADR 0019). */
export type Earned = Scoreboard['difficulties'];

/**
 * The Player's scoreboard, from all their recorded runs (ADR 0018): a run recorded before locking
 * shipped, or one that synced late, counts on its own Day and so in its own week. "This week" is the
 * week of the server clock's today in `timeZone`. Awards any recorded runs first (ADR 0016).
 */
export async function scoreboard(adapters: ProgressAdapters, player: PlayerId, timeZone: string): Promise<Scoreboard> {
  return (await progressOf(adapters, player, timeZone)).scoreboard;
}

/** The Player's scoreboard, and what training alone has opened, as `scoreboard` works them out. */
export async function progressOf(
  adapters: ProgressAdapters,
  player: PlayerId,
  timeZone: string,
): Promise<{ scoreboard: Scoreboard; earned: Earned }> {
  await awardPendingRuns(adapters, player);
  const days = trainedDays(await adapters.sessionRuns.recordedAfter(player, 0));
  const monday = mondayOf(dayOf({ startedAt: adapters.clock.now(), timeZone }));
  const thisWeek = trainedDaysByWeek(days).get(monday) ?? [];
  // Every Player's goal is the default until a Parent can set it.
  const goal = DEFAULT_WEEKLY_GOAL;
  const earned = { ...openedByTraining(days.size), trainedDays: days.size };
  return {
    scoreboard: {
      week: { monday, trainedDays: thisWeek, goal, met: isWeekMet(thisWeek.length, goal) },
      weeksMet: weeksMet(days, () => goal),
      // Until a Parent can open Difficulties sooner, what is open is what training earned.
      difficulties: earned,
    },
    earned,
  };
}
