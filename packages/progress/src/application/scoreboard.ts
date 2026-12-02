import type { PlayerId } from '@thjalfurinn/shared';
import {
  currentWeeklyGoal,
  type Day,
  type Difficulty,
  dayOf,
  isWeekMet,
  mondayOf,
  type NextDifficulty,
  type OpenedUpTo,
  openDifficulties,
  openedByTraining,
  trainedDays,
  trainedDaysByWeek,
  weeklyGoalOf,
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
    /** The highest open Difficulty, by training or the Parent: every one up to it is open. */
    open: Difficulty;
    trainedDays: number;
    /** The next locked Difficulty, or null when all are open. */
    next: NextDifficulty | null;
  };
};

/** What training alone has opened: the Parent's setting plays no part (ADR 0019). */
export type Earned = Scoreboard['difficulties'];

/** The Player's Weekly Goal as a Parent sets it: now, and a raise waiting for next Monday, or null. */
export type WeeklyGoalSetting = { current: number; pending: number | null };

/**
 * The Player's scoreboard, from all their recorded runs (ADR 0018): a run recorded before locking
 * shipped, or one that synced late, counts on its own Day and so in its own week. "This week" is the
 * week of the server clock's today in `timeZone`. Awards any recorded runs first (ADR 0016).
 */
export async function scoreboard(adapters: ProgressAdapters, player: PlayerId, timeZone: string): Promise<Scoreboard> {
  return (await progressOf(adapters, player, timeZone)).scoreboard;
}

/**
 * The Player's scoreboard, what training alone has opened, and the Parent's settings (the Weekly Goal
 * and "opened up to"), as `scoreboard` works them out. Open Difficulties are the higher of training
 * and the "opened up to" setting.
 */
export async function progressOf(
  adapters: ProgressAdapters,
  player: PlayerId,
  timeZone: string,
): Promise<{ scoreboard: Scoreboard; earned: Earned; weeklyGoal: WeeklyGoalSetting; openedUpTo: OpenedUpTo }> {
  await awardPendingRuns(adapters, player);
  const days = trainedDays(await adapters.sessionRuns.recordedAfter(player, 0));
  const monday = mondayOf(dayOf({ startedAt: adapters.clock.now(), timeZone }));
  const thisWeek = trainedDaysByWeek(days).get(monday) ?? [];
  const changes = await adapters.weeklyGoals.changesOf(player);
  const goal = weeklyGoalOf(changes, monday);
  const current = currentWeeklyGoal(changes);
  const earned = { ...openedByTraining(days.size), trainedDays: days.size };
  const openedUpTo = await adapters.openedUpTo.latest(player);
  return {
    scoreboard: {
      week: { monday, trainedDays: thisWeek, goal, met: isWeekMet(thisWeek.length, goal) },
      weeksMet: weeksMet(days, (week) => weeklyGoalOf(changes, week)),
      difficulties: { ...openDifficulties(days.size, openedUpTo), trainedDays: days.size },
    },
    earned,
    weeklyGoal: { current, pending: current > goal ? current : null },
    openedUpTo,
  };
}
