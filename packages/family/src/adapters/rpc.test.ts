// The Family context's part of the contract, through the contract client, on the fakes.
import { createRouterClient } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import { createFamilyFakes } from '../testing/index.ts';
import { createFamilyRouter } from './rpc.ts';

const anna = 'parent-anna';
const bjorn = 'parent-bjorn';

function family() {
  const fakes = createFamilyFakes();
  const router = createFamilyRouter(fakes);
  /** The contract as the Parent `parent` calls it, in Player Mode for `activePlayer` or not. */
  const as = (parent: string, activePlayer: string | null = null) =>
    createRouterClient(router, {
      context: { signedIn: { parent, device: 'device-tablet', activePlayer, isAdmin: false } },
    });
  return { fakes, as };
}

const sara = { name: 'Sara', number: 7, pin: '1234', consent: true } as const;

type Client = ReturnType<ReturnType<typeof family>['as']>;

describe('creating a Player', () => {
  it("lists the new Player on the Parent's home by name and number, and never the PIN", async () => {
    const { as } = family();

    const created = await as(anna).createPlayer(sara);

    expect(await as(anna).players()).toEqual([{ id: created.id, name: 'Sara', number: 7 }]);
  });

  it("refuses a name another of the Parent's Players has, compared trimmed and in any case", async () => {
    const { as } = family();
    await as(anna).createPlayer(sara);

    await expect(as(anna).createPlayer({ ...sara, name: '  sARA ' })).rejects.toMatchObject({ code: 'NameTaken' });
  });

  it('lets another family use a name, and siblings share a shirt number and a PIN', async () => {
    const { as } = family();
    await as(anna).createPlayer(sara);
    await as(bjorn).createPlayer(sara);

    await as(anna).createPlayer({ ...sara, name: 'Jón' });

    expect((await as(anna).players()).map((player) => [player.name, player.number])).toEqual([
      ['Sara', 7],
      ['Jón', 7],
    ]);
  });

  it('is refused without Consent, and keeps nothing', async () => {
    const { as } = family();

    // @ts-expect-error The contract allows only `consent: true`; an old or hand-made client may send false.
    await expect(as(anna).createPlayer({ ...sara, consent: false })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(await as(anna).players()).toEqual([]);
  });

  it('records when Consent was given, from the clock', async () => {
    const { as, fakes } = family();
    fakes.clock.set(new Date('2026-10-04T09:30:00Z'));

    await as(anna).createPlayer(sara);

    expect((await fakes.players.ofParent(anna))[0]?.consentedAt).toEqual(new Date('2026-10-04T09:30:00Z'));
  });

  it.each([
    ['an empty name', { name: '   ' }],
    ['a name over 50 characters', { name: 'S'.repeat(51) }],
    ['a shirt number over 99', { number: 100 }],
    ['a negative shirt number', { number: -1 }],
    ['a PIN of 3 digits', { pin: '123' }],
    ['a PIN with a letter', { pin: '12a4' }],
  ])('is refused with %s', async (_, change) => {
    const { as } = family();

    await expect(as(anna).createPlayer({ ...sara, ...change })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});

describe('editing a Player', () => {
  it('changes the name and shirt number', async () => {
    const { as } = family();
    const { id } = await as(anna).createPlayer(sara);

    await as(anna).updatePlayer({ playerId: id, name: 'Sara Björk', number: 10 });

    expect(await as(anna).players()).toEqual([{ id, name: 'Sara Björk', number: 10 }]);
  });

  it('lets a Player keep their own name in another case', async () => {
    const { as } = family();
    const { id } = await as(anna).createPlayer(sara);

    expect(await as(anna).updatePlayer({ playerId: id, name: 'SARA', number: 7 })).toEqual({
      id,
      name: 'SARA',
      number: 7,
    });
  });

  it("refuses a sibling's name", async () => {
    const { as } = family();
    await as(anna).createPlayer(sara);
    const jon = await as(anna).createPlayer({ ...sara, name: 'Jón' });

    await expect(as(anna).updatePlayer({ playerId: jon.id, name: 'sara', number: 7 })).rejects.toMatchObject({
      code: 'NameTaken',
    });
  });

  it("refuses another family's Player, and leaves it as it was", async () => {
    const { as } = family();
    const { id } = await as(bjorn).createPlayer(sara);

    await expect(as(anna).updatePlayer({ playerId: id, name: 'Jón', number: 9 })).rejects.toMatchObject({
      code: 'NotYourPlayer',
    });
    expect(await as(bjorn).players()).toEqual([{ id, name: 'Sara', number: 7 }]);
  });
});

describe('resetting a PIN', () => {
  it('replaces the PIN and clears a wrong-PIN lockout', async () => {
    const { as, fakes } = family();
    // Locked out by five wrong PINs: Player Mode (#45) is how that happens through the contract.
    const id = fakes.ids.next();
    await fakes.players.add({
      id,
      parent: anna,
      name: 'Sara',
      number: 7,
      pinHash: await fakes.pins.hash('1234'),
      consentedAt: new Date('2026-09-01T17:00:00Z'),
      wrongPins: 5,
      lockedUntil: new Date('2026-09-01T17:01:00Z'),
    });

    await as(anna).setPin({ playerId: id, pin: '9876' });

    const player = await fakes.players.byId(id);
    expect({
      newPin: await fakes.pins.matches('9876', player?.pinHash ?? ''),
      oldPin: await fakes.pins.matches('1234', player?.pinHash ?? ''),
      wrongPins: player?.wrongPins,
      lockedUntil: player?.lockedUntil,
    }).toEqual({ newPin: true, oldPin: false, wrongPins: 0, lockedUntil: null });
  });

  it("refuses another family's Player", async () => {
    const { as } = family();
    const { id } = await as(bjorn).createPlayer(sara);

    await expect(as(anna).setPin({ playerId: id, pin: '0000' })).rejects.toMatchObject({ code: 'NotYourPlayer' });
  });
});

describe('who may call', () => {
  it("lists only the Parent's own Players", async () => {
    const { as } = family();
    await as(bjorn).createPlayer(sara);

    expect(await as(anna).players()).toEqual([]);
  });

  // ADR 0004: a child in Player Mode can't reach their Parent's account.
  it.each([
    ['createPlayer', (client: Client) => client.createPlayer({ ...sara, name: 'Jón' })],
    ['updatePlayer', (client: Client, id: string) => client.updatePlayer({ playerId: id, name: 'Jón', number: 1 })],
    ['setPin', (client: Client, id: string) => client.setPin({ playerId: id, pin: '0000' })],
  ])('closes %s in Player Mode', async (_, call) => {
    const { as } = family();
    const { id } = await as(anna).createPlayer(sara);

    await expect(call(as(anna, id), id)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it("lists the family's Players in Player Mode too, for the Switch Player picker", async () => {
    const { as } = family();
    const { id } = await as(anna).createPlayer(sara);

    expect(await as(anna, id).players()).toEqual([{ id, name: 'Sara', number: 7 }]);
  });

  it('refuses a caller who is not signed in', async () => {
    const client = createRouterClient(createFamilyRouter(createFamilyFakes()), { context: { signedIn: null } });

    await expect(client.players()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
