import { implement } from '@orpc/server';
import { contract } from '@thjalfurinn/contract';
import { createFamilyRouter } from '@thjalfurinn/family';
import { createLibraryRouter } from '@thjalfurinn/library';
import { createProgressRouter } from '@thjalfurinn/progress';
import { createSharedRouter, type SharedContext } from '@thjalfurinn/shared';
import { createTrainingRouter } from '@thjalfurinn/training';
import type { AppAdapters } from './adapters.ts';

const os = implement(contract).$context<SharedContext>();

// Combines each context's part of the contract and wires in its adapters, and the readers one
// context publishes into the ports another reads them through (ADR 0003).
export function createRouter(adapters: AppAdapters) {
  return os.router({
    shared: createSharedRouter(adapters.shared),
    family: createFamilyRouter(adapters.family),
    library: createLibraryRouter(adapters.library),
    training: createTrainingRouter(adapters.training),
    progress: createProgressRouter(adapters.progress),
  });
}
