import { implement } from '@orpc/server';
import type { SharedContext } from '@thjalfurinn/shared';
import type { TrainingAdapters } from '../application/training-adapters.ts';
import { trainingContract } from '../contract.ts';

const os = implement(trainingContract).$context<SharedContext>();

// The Training context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createTrainingRouter(_adapters: TrainingAdapters) {
  return os.router({});
}
