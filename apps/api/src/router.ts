import { call, implement, ORPCError } from '@orpc/server';
import { contract } from '@thjalfurinn/contract';
import { createFamilyRouter, playersOfParent } from '@thjalfurinn/family';
import { createLibraryRouter, exercisesByIds } from '@thjalfurinn/library';
import { awardPendingRuns, createProgressRouter, type ProgressAdapters } from '@thjalfurinn/progress';
import { createSharedRouter, type ParentId, type SharedContext } from '@thjalfurinn/shared';
import { createTrainingRouter, sessionRunsRecordedAfter, type TrainingAdapters } from '@thjalfurinn/training';
import type { AppAdapters } from './adapters.ts';

const os = implement(contract).$context<SharedContext>();

/**
 * Nothing is callable signed out (ADR 0016): every procedure answers 401 before its input is
 * read. Each procedure's audience middleware then checks who is signed in.
 */
const signedInOnly = os.middleware(async ({ context, next }) => {
  if (context.signedIn === null) throw new ORPCError('UNAUTHORIZED');
  return await next();
});

/** `family`'s published reader of a Parent's Players, as `training` and `progress` read it. */
export function parentsPlayers(family: AppAdapters['family']) {
  return { ofParent: async (parent: ParentId) => await playersOfParent(family, parent) };
}

// Combines each context's part of the contract and wires in its adapters, and the readers one
// context publishes into the ports another reads them through (ADR 0003).
export function createRouter(adapters: AppAdapters) {
  const training: TrainingAdapters = {
    ...adapters.training,
    players: parentsPlayers(adapters.family),
    exercises: {
      existing: async (ids) => (await exercisesByIds(adapters.library, ids)).map((exercise) => exercise.id),
    },
  };
  const progress: ProgressAdapters = {
    ...adapters.progress,
    players: parentsPlayers(adapters.family),
    sessionRuns: {
      recordedAfter: async (player, sequence) => await sessionRunsRecordedAfter(adapters.training, player, sequence),
    },
    exercises: { byIds: async (ids) => await exercisesByIds(adapters.library, ids) },
  };
  const trainingRouter = createTrainingRouter(training);

  return os.use(signedInOnly).router({
    shared: createSharedRouter(adapters.shared),
    family: createFamilyRouter({ ...adapters.family, devices: adapters.auth.devices }),
    library: createLibraryRouter(adapters.library),
    training: {
      ...trainingRouter,
      // Once a run is recorded, Progress awards it (ADR 0016). A failure here doesn't fail the
      // recording, which has committed: the next Progress read catches up.
      recordRun: os.training.recordRun.handler(async ({ context, input }) => {
        const recorded = await call(trainingRouter.recordRun, input, { context });
        try {
          await awardPendingRuns(progress, input.playerId);
        } catch (error) {
          adapters.errorReports.report(error);
        }
        return recorded;
      }),
    },
    progress: createProgressRouter(progress),
  });
}
