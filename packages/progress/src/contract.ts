import { oc } from '@orpc/contract';
import { skills } from '@thjalfurinn/shared/contract';
import { z } from 'zod';

// Public to apps/web: the Progress context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.

/** Brons, Silfur, Gull, Platína, Demantur, Goðsögn, lowest first. */
const tier = z.enum(['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']);
const skill = z.enum(skills);

/** Where the Player stood: every Skill's rating in the fixed order, the Overall Rating and the Tier. */
const standing = z.object({
  skillRatings: z.array(z.object({ skill, rating: z.int() })),
  overallRating: z.int(),
  tier,
});

const RunNotFound = { status: 404, message: 'You have no Session Run with that id.' };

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
        }),
      ]),
    )
    .errors({ RunNotFound }),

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
