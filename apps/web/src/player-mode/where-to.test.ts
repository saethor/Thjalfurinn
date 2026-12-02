import { describe, expect, it } from 'vitest';
import { homeFor, signedOutGoesTo } from './where-to.ts';

const anna = 'parent-anna';
const bjorn = 'parent-bjorn';
const inPlayerMode = { mode: 'player', parentId: anna } as const;
const parentsHands = { mode: 'parent', parentId: anna } as const;

describe('the screen a Device opens', () => {
  it('sends a Device in Player Mode from a Parent screen to the Player Mode home', () => {
    expect(homeFor('parent', inPlayerMode)).toBe('/player');
  });

  it('sends a Device in the Parent’s hands from a Player Mode screen to the Parent home', () => {
    expect(homeFor('player', parentsHands)).toBe('/');
  });

  it('opens a screen for the mode the Device is in', () => {
    expect([homeFor('parent', parentsHands), homeFor('player', inPlayerMode)]).toEqual([null, null]);
  });

  // With no wifi and nothing kept, the screen opens: it can't reach the server either, which is the check.
  it('opens either screen when the mode can’t be known', () => {
    expect([homeFor('parent', null), homeFor('player', null)]).toEqual([null, null]);
  });
});

describe('a Device whose Parent’s session has ended', () => {
  it('stays on the Player Mode home while that Parent’s runs wait to be sent', () => {
    const outbox = [{ parentId: anna, status: 'waiting' }] as const;

    expect(signedOutGoesTo(inPlayerMode, outbox)).toBe('/player');
  });

  it('goes to sign in with nothing waiting', () => {
    expect(signedOutGoesTo(inPlayerMode, [])).toBe('/sign-in');
  });

  // Those runs never send under this Parent, and a failed run is never sent again.
  it('goes to sign in when only another Parent’s runs, or failed runs, are in the Outbox', () => {
    const outbox = [
      { parentId: bjorn, status: 'waiting' },
      { parentId: anna, status: 'failed' },
    ] as const;

    expect(signedOutGoesTo(inPlayerMode, outbox)).toBe('/sign-in');
  });

  it('goes to sign in when it was in the Parent’s hands, or its mode was never kept', () => {
    const outbox = [{ parentId: anna, status: 'waiting' }] as const;

    expect([signedOutGoesTo(parentsHands, outbox), signedOutGoesTo(null, outbox)]).toEqual(['/sign-in', '/sign-in']);
  });
});
