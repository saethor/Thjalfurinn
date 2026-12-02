import { implement } from '@orpc/server';
import type { SharedContext } from '@thjalfurinn/shared';
import type { LibraryAdapters } from '../application/library-adapters.ts';
import { libraryContract } from '../contract.ts';

const os = implement(libraryContract).$context<SharedContext>();

// The Library context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createLibraryRouter(_adapters: LibraryAdapters) {
  return os.router({});
}
