import { implement } from '@orpc/server';
import type { SharedContext } from '@thjalfurinn/shared';
import type { FamilyAdapters } from '../application/family-adapters.ts';
import { familyContract } from '../contract.ts';

const os = implement(familyContract).$context<SharedContext>();

// The Family context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createFamilyRouter(_adapters: FamilyAdapters) {
  return os.router({});
}
