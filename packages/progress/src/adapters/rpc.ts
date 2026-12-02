import { implement } from '@orpc/server';
import type { SharedContext } from '@thjalfurinn/shared';
import type { ProgressAdapters } from '../application/progress-adapters.ts';
import { progressContract } from '../contract.ts';

const os = implement(progressContract).$context<SharedContext>();

// The Progress context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createProgressRouter(_adapters: ProgressAdapters) {
  return os.router({});
}
