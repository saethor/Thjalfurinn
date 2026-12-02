import { implement } from '@orpc/server';
import type { SharedAdapters } from '../application/shared-adapters.ts';
import { sharedContract } from '../contract.ts';
import type { SignedIn } from '../domain/signed-in.ts';

/**
 * The per-request context every context's procedures start from: who is signed in on this
 * device, or nobody. apps/api fills it from the session; each audience's middleware checks it
 * (ADR 0016).
 */
export type SharedContext = { signedIn: SignedIn | null };

const os = implement(sharedContract).$context<SharedContext>();

// The Shared context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createSharedRouter(_adapters: SharedAdapters) {
  return os.router({});
}
