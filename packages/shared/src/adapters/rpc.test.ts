// The Player audience (ADR 0016), on a procedure that answers with what its middleware resolved.
import { call, os } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import type { SignedIn } from '../domain/signed-in.ts';
import { playerAudience, type SharedContext } from './rpc.ts';

const whoAmI = os
  .$context<SharedContext>()
  .use(playerAudience)
  .handler(({ context }) => ({ parent: context.parent, player: context.player }));

const parentSession: SignedIn = { parent: 'parent-anna', device: 'device-tablet', activePlayer: null, isAdmin: false };

describe('the Player audience', () => {
  it('acts as the Player the session is in Player Mode for', async () => {
    const signedIn = { ...parentSession, activePlayer: 'player-sara' };

    expect(await call(whoAmI, undefined, { context: { signedIn } })).toEqual({
      parent: 'parent-anna',
      player: 'player-sara',
    });
  });

  it('refuses a Parent session that is not in Player Mode', async () => {
    await expect(call(whoAmI, undefined, { context: { signedIn: parentSession } })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('refuses a caller who is not signed in', async () => {
    await expect(call(whoAmI, undefined, { context: { signedIn: null } })).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });
});
