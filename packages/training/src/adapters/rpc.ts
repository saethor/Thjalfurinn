import { implement, ORPCError } from '@orpc/server';
import { familyAudience, playerAudience, type SharedContext } from '@thjalfurinn/shared';
import { lastIntensity, recordRun } from '../application/record-run.ts';
import type { TrainingAdapters } from '../application/training-adapters.ts';
import { trainingContract } from '../contract.ts';
import { InvalidSessionRun, NotYourPlayer, RunIdTaken, UnknownExercise } from '../domain/errors.ts';

const os = implement(trainingContract).$context<SharedContext>();

// The Training context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createTrainingRouter(adapters: TrainingAdapters) {
  return os.router({
    recordRun: os.recordRun.use(familyAudience).handler(async ({ context, input, errors }) => {
      const { playerId, startedAt, endedAt, ...facts } = input;
      try {
        const runId = await recordRun(adapters, context.parent, {
          ...facts,
          player: playerId,
          startedAt: new Date(startedAt),
          endedAt: new Date(endedAt),
        });
        return { runId };
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        if (error instanceof UnknownExercise) throw errors.UnknownExercise({ data: { exerciseId: error.exerciseId } });
        if (error instanceof RunIdTaken) throw errors.RunIdTaken();
        if (error instanceof InvalidSessionRun) throw new ORPCError('BAD_REQUEST', { message: error.message });
        throw error;
      }
    }),

    lastIntensity: os.lastIntensity
      .use(playerAudience)
      .handler(async ({ context }) => await lastIntensity(adapters, context.player)),
  });
}
