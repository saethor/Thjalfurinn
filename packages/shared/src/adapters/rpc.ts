import { os as base, implement, ORPCError } from '@orpc/server';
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

const middleware = base.$context<SharedContext>();

/**
 * The Parent audience (ADR 0016): a signed-in Parent with no active Player. Closed in Player Mode
 * (ADR 0004), so a child can't reach their Parent's account. The procedure gets the Parent.
 */
export const parentAudience = middleware.middleware(async ({ context, next }) => {
  if (context.signedIn === null) throw new ORPCError('UNAUTHORIZED');
  if (context.signedIn.activePlayer !== null) throw new ORPCError('FORBIDDEN');
  return await next({ context: { parent: context.signedIn.parent } });
});

/**
 * The Family audience (ADR 0016): the Parent's session, in Player Mode or not. The procedure gets
 * the Parent, the active Player if any, whether the Parent is the Admin, and the device's sign-in
 * (which Player Mode is held on). A Player id it receives must be checked against the Parent by
 * the use case.
 */
export const familyAudience = middleware.middleware(async ({ context, next }) => {
  if (context.signedIn === null) throw new ORPCError('UNAUTHORIZED');
  const { parent, activePlayer, device, isAdmin } = context.signedIn;
  return await next({ context: { parent, activePlayer, device, isAdmin } });
});

/**
 * The Player audience (ADR 0016): a session in Player Mode. The procedure gets the Player, only
 * ever from the session, and the Parent whose session it is.
 */
export const playerAudience = middleware.middleware(async ({ context, next }) => {
  if (context.signedIn === null) throw new ORPCError('UNAUTHORIZED');
  const { parent, activePlayer } = context.signedIn;
  if (activePlayer === null) throw new ORPCError('FORBIDDEN');
  return await next({ context: { parent, player: activePlayer } });
});

// The Shared context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createSharedRouter(_adapters: SharedAdapters) {
  return os.router({});
}
