import { oc } from '@orpc/contract';
import { skills } from '@thjalfurinn/shared/contract';
import { z } from 'zod';
import { WEEKLY_GOAL_RANGE } from './domain/weekly-goal-range.ts';

// Public to apps/web: the Progress context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.

/** Brons, Silfur, Gull, Platína, Demantur, Goðsögn, lowest first. */
const tier = z.enum(['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']);
const skill = z.enum(skills);
/** Byrjandi, Miðstig, Framhald, easiest first. */
const difficulty = z.enum(['beginner', 'intermediate', 'advanced']);

/** Where the Player stood: every Skill's rating in the fixed order, the Overall Rating and the Tier. */
const standing = z.object({
  skillRatings: z.array(z.object({ skill, rating: z.int() })),
  overallRating: z.int(),
  tier,
});

/** Open Difficulties: the highest open one, the Trained Days so far, and the next one to open. */
const openDifficulties = z.object({
  /** The highest open Difficulty: every one up to it is open. */
  open: difficulty,
  trainedDays: z.int(),
  /**
   * The next locked Difficulty, the Trained Days that open it, and those its span starts at (the
   * previous threshold). Null when all are open.
   */
  next: z.object({ difficulty, threshold: z.int(), spanFrom: z.int() }).nullable(),
});

/** What the scoreboard and the device's locks need. */
const scoreboard = z.object({
  /** This week: the Monday–Sunday week of today in `timeZone`. */
  week: z.object({
    /** The week's Monday, `YYYY-MM-DD`. */
    monday: z.iso.date(),
    /** This week's Trained Days, earliest first. */
    trainedDays: z.array(z.iso.date()),
    /** The week's Weekly Goal. */
    goal: z.int(),
    /** This week's Trained Days have reached its goal. */
    met: z.boolean(),
  }),
  /** The weeks met, all-time. It never goes down. */
  weeksMet: z.int(),
  difficulties: openDifficulties,
});

/**
 * A Parent's "opened up to" setting (ADR 0019): nothing above Byrjandi, Miðstig, or Framhald (which
 * opens Miðstig with it).
 */
const openedUpTo = z.enum(['none', 'intermediate', 'advanced']);

const RunNotFound = { status: 404, message: 'You have no Session Run with that id.' };
const NotYourPlayer = { status: 404, message: 'You have no Player with that id.' };

export const progressContract = {
  /**
   * Player. A recorded run's award and where the Player stood before and after it, for the scoring
   * screen, which polls while it is `pending`. Another Player's run is `RunNotFound`.
   */
  runResult: oc
    .input(z.object({ runId: z.string() }))
    .output(
      z.discriminatedUnion('status', [
        z.object({ status: z.literal('pending') }),
        z.object({
          status: z.literal('awarded'),
          /** Skill Points per Skill that earned any, in the order the run's Exercises list them. */
          points: z.array(z.object({ skill, points: z.int() })),
          /** The run's Day has reached the Daily Cap. */
          dailyCapReached: z.boolean(),
          before: standing,
          after: standing,
          /**
           * The Difficulty training opened with this run: open with the runs recorded up to and
           * including it, but not before it (ADR 0020). Null when it opened none, or when the
           * Parent's current setting already opens it.
           */
          opened: difficulty.nullable(),
          /**
           * The Monday, `YYYY-MM-DD`, of the week this run met: its Day was a new Trained Day, and
           * with it the week's Trained Days first reached the week's goal. Null for any other run,
           * and for a late run it is a week that may have ended.
           */
          weekMet: z.iso.date().nullable(),
        }),
      ]),
    )
    .errors({ RunNotFound }),

  /**
   * Player. What the scoreboard and the device's locks need, with every run recorded so far awarded.
   * The device keeps the last answer per Player and locks from it (ADR 0020). `timeZone` is the
   * device's IANA time zone, for the Player's week.
   */
  scoreboard: oc.input(z.object({ timeZone: z.string() })).output(scoreboard),

  /**
   * Parent. Every one of the Parent's Players, oldest first: their scoreboard exactly as they see it,
   * and their settings. Never another family's. `timeZone` is the Parent device's IANA time zone, for
   * each Player's week. The Parent home joins it with `family.players` by `playerId`.
   */
  familyProgress: oc.input(z.object({ timeZone: z.string() })).output(
    z.array(
      scoreboard.extend({
        playerId: z.string(),
        settings: z.object({
          weeklyGoal: z.object({
            /** This week's Weekly Goal. */
            thisWeek: z.int(),
            /** The goal now: the latest a Parent set, or 3. */
            current: z.int(),
            /** A raise waiting for next Monday, or null. */
            pending: z.int().nullable(),
          }),
          /** The Parent's "opened up to" setting, `none` until they change it. */
          openedUpTo,
          /** What training alone has opened, with its Trained Days and the next threshold. */
          earned: openDifficulties,
          /** The Trained Days that open each Difficulty above Byrjandi. */
          thresholds: z.object({ intermediate: z.int(), advanced: z.int() }),
        }),
      }),
    ),
  ),

  /**
   * Parent. Sets one of the Parent's Players' Weekly Goal. Lowering it counts this week, raising it
   * from next Monday. `timeZone` is the Parent device's IANA time zone, whose today puts the change
   * in a week. Another family's Player is `NotYourPlayer`.
   */
  setWeeklyGoal: oc
    .input(
      z.object({
        playerId: z.string(),
        goal: z.int().min(WEEKLY_GOAL_RANGE.min).max(WEEKLY_GOAL_RANGE.max),
        timeZone: z.string(),
      }),
    )
    .errors({ NotYourPlayer }),

  /**
   * Parent. Opens one of the Parent's Players' Difficulties up to `openedUpTo`, from now on. A
   * setting below what training earned is stored, and closes nothing. Another family's Player is
   * `NotYourPlayer`.
   */
  setOpenedUpTo: oc.input(z.object({ playerId: z.string(), openedUpTo })).errors({ NotYourPlayer }),

  /** Player. The Player's own Player Card: where they stand now, with every run recorded so far awarded. */
  playerCard: oc.output(
    z.object({
      /** All six Skills in the fixed order, untrained ones with 0. */
      skills: z.array(z.object({ skill, points: z.int(), rating: z.int() })),
      overallRating: z.int(),
      tier,
      totalPoints: z.int(),
      /** The total Skill Points that reach the next Tier; null at Goðsögn. */
      nextThreshold: z.int().nullable(),
    }),
  ),
};

// The Weekly Goals a Parent can set, so the web app's control matches the check.
export { WEEKLY_GOAL_RANGE };
