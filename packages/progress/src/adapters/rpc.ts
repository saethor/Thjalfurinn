import { implement } from '@orpc/server';
import { parentAudience, playerAudience, type SharedContext } from '@thjalfurinn/shared';
import { familyProgress } from '../application/family-progress.ts';
import { playerCard } from '../application/player-card.ts';
import type { ProgressAdapters } from '../application/progress-adapters.ts';
import { runResult } from '../application/run-result.ts';
import { scoreboard } from '../application/scoreboard.ts';
import { setOpenedUpTo } from '../application/set-opened-up-to.ts';
import { setWeeklyGoal } from '../application/weekly-goal.ts';
import { progressContract } from '../contract.ts';
import { NotYourPlayer, RunNotFound } from '../domain/errors.ts';
import type { Standing } from '../domain/standing.ts';

const os = implement(progressContract).$context<SharedContext>();

// The Progress context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createProgressRouter(adapters: ProgressAdapters) {
  return os.router({
    runResult: os.runResult.use(playerAudience).handler(async ({ context, input, errors }) => {
      try {
        const result = await runResult(adapters, context.player, input.runId);
        if (result.status === 'pending') return result;
        return {
          status: result.status,
          points: [...result.award.points].map(([skill, points]) => ({ skill, points })),
          dailyCapReached: result.award.dailyCapReached,
          before: shown(result.before),
          after: shown(result.after),
          opened: result.opened,
          weekMet: result.weekMet,
        };
      } catch (error) {
        if (error instanceof RunNotFound) throw errors.RunNotFound();
        throw error;
      }
    }),

    scoreboard: os.scoreboard
      .use(playerAudience)
      .handler(async ({ context, input }) => await scoreboard(adapters, context.player, input.timeZone)),

    familyProgress: os.familyProgress
      .use(parentAudience)
      .handler(async ({ context, input }) => await familyProgress(adapters, context.parent, input.timeZone)),

    setWeeklyGoal: os.setWeeklyGoal.use(parentAudience).handler(async ({ context, input, errors }) => {
      try {
        await setWeeklyGoal(adapters, context.parent, input);
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        throw error;
      }
    }),

    setOpenedUpTo: os.setOpenedUpTo.use(parentAudience).handler(async ({ context, input, errors }) => {
      try {
        await setOpenedUpTo(adapters, context.parent, input.playerId, input.openedUpTo);
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        throw error;
      }
    }),

    playerCard: os.playerCard
      .use(playerAudience)
      .handler(async ({ context }) => await playerCard(adapters, context.player)),
  });
}

function shown({ skills, overallRating, tier }: Standing) {
  return { skillRatings: skills.map(({ skill, rating }) => ({ skill, rating })), overallRating, tier };
}
