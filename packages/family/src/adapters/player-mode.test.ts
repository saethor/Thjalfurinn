// Entering Player Mode and Switch Player, through the contract client, on the fakes. Each device's
// session is read from the fake devices on every call, as apps/api reads it from Better Auth.
import { createRouterClient } from '@orpc/server';
import { describe, expect, it } from 'vitest';
import { createFamilyFakes } from '../testing/index.ts';
import { createFamilyRouter } from './rpc.ts';

const anna = 'parent-anna';
const bjorn = 'parent-bjorn';

function family() {
  const fakes = createFamilyFakes();
  const router = createFamilyRouter(fakes);
  /** The contract as the Parent `parent` calls it from `device`, in Player Mode there or not. */
  const on = (device: string, parent: string = anna, isAdmin = false) =>
    createRouterClient(router, {
      context: () => ({ signedIn: { parent, device, activePlayer: fakes.devices.activePlayerOn(device), isAdmin } }),
    });
  return { fakes, on };
}

const sara = { name: 'Sara', number: 7, pin: '1234', consent: true } as const;
const jon = { name: 'Jón', number: 9, pin: '5678', consent: true } as const;

describe("the device's mode", () => {
  it('is the Parent, and says whether they are the Admin, until a Player enters Player Mode', async () => {
    const { on } = family();

    expect(await on('tablet', anna, true).device()).toMatchObject({ mode: 'parent', isAdmin: true });
  });

  it('is Player Mode for the Player who typed their PIN, with their name and number', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);

    await on('tablet').enterPlayerMode({ playerId: id, pin: '1234' });

    expect(await on('tablet').device()).toMatchObject({ mode: 'player', player: { id, name: 'Sara', number: 7 } });
  });

  it('names the Parent signed in on the device, in Player Mode or not', async () => {
    const { on } = family();
    const { id } = await on('tablet', bjorn).createPlayer(sara);
    const before = await on('tablet', bjorn).device();

    await on('tablet', bjorn).enterPlayerMode({ playerId: id, pin: '1234' });

    expect([before.parentId, (await on('tablet', bjorn).device()).parentId]).toEqual([bjorn, bjorn]);
  });
});

describe('entering Player Mode', () => {
  it("refuses another family's Player, whatever the PIN", async () => {
    const { on } = family();
    const { id } = await on('phone', bjorn).createPlayer(sara);

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '1234' })).rejects.toMatchObject({
      code: 'NotYourPlayer',
    });
  });

  it('says how many tries are left after a wrong PIN, and stays with the Parent', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);
    await wrong(on('tablet'), id, '0000');

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '1111' })).rejects.toMatchObject({
      code: 'WrongPin',
      data: { attemptsLeft: 3 },
    });
    expect(await on('tablet').device()).toMatchObject({ mode: 'parent', isAdmin: false });
  });

  it('starts the count again after a right PIN', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);
    for (const pin of ['0000', '1111', '2222', '3333']) await wrong(on('tablet'), id, pin);
    await on('tablet').enterPlayerMode({ playerId: id, pin: '1234' });

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '0000' })).rejects.toMatchObject({
      data: { attemptsLeft: 4 },
    });
  });

  it('applies to this device only, so the Parent’s phone stays theirs', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);

    await on('tablet').enterPlayerMode({ playerId: id, pin: '1234' });

    expect(await on('phone').device()).toMatchObject({ mode: 'parent', isAdmin: false });
  });

  it('lets two siblings be in Player Mode on two tablets at once', async () => {
    const { on } = family();
    const saraId = (await on('phone').createPlayer(sara)).id;
    const jonId = (await on('phone').createPlayer(jon)).id;

    await on('tablet-1').enterPlayerMode({ playerId: saraId, pin: '1234' });
    await on('tablet-2').enterPlayerMode({ playerId: jonId, pin: '5678' });

    expect([(await on('tablet-1').device()).mode, await on('tablet-2').device()]).toMatchObject([
      'player',
      { mode: 'player', player: { id: jonId, name: 'Jón', number: 9 } },
    ]);
  });
});

describe('the wrong-PIN lockout', () => {
  it('locks the Player for a minute on the fifth wrong PIN in a row', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);
    for (const pin of ['0000', '1111', '2222', '3333']) await wrong(on('tablet'), id, pin);

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '4444' })).rejects.toMatchObject({
      code: 'PinLocked',
      data: { retryAfterSeconds: 60 },
    });
  });

  it('refuses even the right PIN while locked, and says how long is left', async () => {
    const { on, fakes } = family();
    const { id } = await on('tablet').createPlayer(sara);
    await lockOut(on('tablet'), id);
    fakes.clock.set(new Date('2026-09-01T17:00:45Z'));

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '1234' })).rejects.toMatchObject({
      code: 'PinLocked',
      data: { retryAfterSeconds: 15 },
    });
  });

  it('holds on another device too, so moving to another tablet does not help', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);
    await lockOut(on('tablet'), id);

    await expect(on('phone').enterPlayerMode({ playerId: id, pin: '1234' })).rejects.toMatchObject({
      code: 'PinLocked',
    });
  });

  it('unlocks by itself after a minute', async () => {
    const { on, fakes } = family();
    const { id } = await on('tablet').createPlayer(sara);
    await lockOut(on('tablet'), id);
    fakes.clock.set(new Date('2026-09-01T17:01:00Z'));

    await on('tablet').enterPlayerMode({ playerId: id, pin: '1234' });

    expect((await on('tablet').device()).mode).toBe('player');
  });

  it('gives five fresh tries after the lockout', async () => {
    const { on, fakes } = family();
    const { id } = await on('tablet').createPlayer(sara);
    await lockOut(on('tablet'), id);
    fakes.clock.set(new Date('2026-09-01T17:01:00Z'));

    await expect(on('tablet').enterPlayerMode({ playerId: id, pin: '0000' })).rejects.toMatchObject({
      data: { attemptsLeft: 4 },
    });
  });

  it('counts PINs typed at once one by one, so a burst can’t get past the lockout', async () => {
    const { on } = family();
    const { id } = await on('tablet').createPlayer(sara);
    const guesses = Array.from({ length: 20 }, (_, n) => String(n).padStart(4, '0'));

    const results = await Promise.allSettled(guesses.map((pin) => on('tablet').enterPlayerMode({ playerId: id, pin })));

    const wrongPins = results.filter((result) => result.status === 'rejected' && result.reason.code === 'WrongPin');
    expect(wrongPins).toHaveLength(4);
  });

  it('is cleared when the Parent sets a new PIN', async () => {
    const { on } = family();
    const { id } = await on('phone').createPlayer(sara);
    await lockOut(on('tablet'), id);

    await on('phone').setPin({ playerId: id, pin: '4321' });

    await on('tablet').enterPlayerMode({ playerId: id, pin: '4321' });
    expect((await on('tablet').device()).mode).toBe('player');
  });
});

describe('Switch Player', () => {
  it('switches the device to a sibling who types their own PIN', async () => {
    const { on } = family();
    const saraId = (await on('tablet').createPlayer(sara)).id;
    const jonId = (await on('tablet').createPlayer(jon)).id;
    await on('tablet').enterPlayerMode({ playerId: saraId, pin: '1234' });

    await on('tablet').enterPlayerMode({ playerId: jonId, pin: '5678' });

    expect(await on('tablet').device()).toMatchObject({
      mode: 'player',
      player: { id: jonId, name: 'Jón', number: 9 },
    });
  });

  it("keeps the Player in Player Mode when a sibling's PIN is wrong", async () => {
    const { on } = family();
    const saraId = (await on('tablet').createPlayer(sara)).id;
    const jonId = (await on('tablet').createPlayer(jon)).id;
    await on('tablet').enterPlayerMode({ playerId: saraId, pin: '1234' });

    await wrong(on('tablet'), jonId, '1234');

    expect(await on('tablet').device()).toMatchObject({ mode: 'player', player: { id: saraId } });
  });
});

type Client = ReturnType<ReturnType<typeof family>['on']>;

async function wrong(client: Client, playerId: string, pin: string) {
  await expect(client.enterPlayerMode({ playerId, pin })).rejects.toMatchObject({ code: 'WrongPin' });
}

async function lockOut(client: Client, playerId: string) {
  for (const pin of ['0000', '1111', '2222', '3333']) await wrong(client, playerId, pin);
  await expect(client.enterPlayerMode({ playerId, pin: '4444' })).rejects.toMatchObject({ code: 'PinLocked' });
}
