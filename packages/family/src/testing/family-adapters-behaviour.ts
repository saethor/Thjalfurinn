import { describe, expect, it } from 'vitest';
import type { FamilyAdapters } from '../application/family-adapters.ts';
import type { Player } from '../domain/player.ts';

/**
 * The Family ports' behaviour, held by the fakes and by the real adapters alike. The real
 * database keeps rows between runs, so every Parent here is new to the run.
 */
export function describeFamilyAdapters(name: string, make: () => Omit<FamilyAdapters, 'devices'>): void {
  describe(name, () => {
    const run = Math.random().toString(36).slice(2, 10);
    let parents = 0;
    const newParent = () => `parent-${run}-${++parents}`;

    const player = (adapters: Omit<FamilyAdapters, 'devices'>, change: Partial<Player> = {}): Player => ({
      id: adapters.ids.next(),
      parent: newParent(),
      name: 'Sara',
      number: 7,
      pinHash: 'hash-of-1234',
      consentedAt: new Date('2026-09-01T17:00:00Z'),
      wrongPins: 0,
      lockedUntil: null,
      ...change,
    });

    it('reads back every stored field of a Player by id, and null for an unknown id', async () => {
      const adapters = make();
      const sara = player(adapters, { wrongPins: 2, lockedUntil: new Date('2026-09-01T17:01:00Z') });
      await adapters.players.add(sara);

      expect([await adapters.players.byId(sara.id), await adapters.players.byId(adapters.ids.next())]).toEqual([
        sara,
        null,
      ]);
    });

    it("lists a Parent's Players oldest first, and no other Parent's", async () => {
      const adapters = make();
      const anna = newParent();
      const first = player(adapters, { parent: anna, name: 'Sara' });
      const second = player(adapters, { parent: anna, name: 'Jón' });
      await adapters.players.add(first);
      await adapters.players.add(second);
      await adapters.players.add(player(adapters));

      expect(await adapters.players.ofParent(anna)).toEqual([first, second]);
    });

    it("changes a Player's name and shirt number", async () => {
      const adapters = make();
      const sara = player(adapters);
      await adapters.players.add(sara);

      await adapters.players.changeDetails(sara.id, { name: 'Sara Björk', number: 10 });

      expect(await adapters.players.byId(sara.id)).toEqual({ ...sara, name: 'Sara Björk', number: 10 });
    });

    it('replaces the PIN hash and clears the wrong-PIN count and lockout', async () => {
      const adapters = make();
      const sara = player(adapters, { wrongPins: 5, lockedUntil: new Date('2026-09-01T17:01:00Z') });
      await adapters.players.add(sara);

      await adapters.players.changePin(sara.id, 'hash-of-9876');

      expect(await adapters.players.byId(sara.id)).toEqual({
        ...sara,
        pinHash: 'hash-of-9876',
        wrongPins: 0,
        lockedUntil: null,
      });
    });

    it('counts a PIN attempt only while the wrong PINs are still what the caller read', async () => {
      const adapters = make();
      const lockedUntil = new Date('2026-09-01T17:01:00Z');
      const sara = player(adapters, { wrongPins: 4 });
      await adapters.players.add(sara);

      const first = await adapters.players.countPinAttempt(sara.id, sara, { wrongPins: 0, lockedUntil });
      const second = await adapters.players.countPinAttempt(sara.id, sara, { wrongPins: 0, lockedUntil });
      const fromLocked = await adapters.players.countPinAttempt(
        sara.id,
        { wrongPins: 0, lockedUntil },
        { wrongPins: 1, lockedUntil: null },
      );

      expect([first, second, fromLocked, await adapters.players.byId(sara.id)]).toEqual([
        true,
        false,
        true,
        { ...sara, wrongPins: 1, lockedUntil: null },
      ]);
    });

    it('clears the wrong-PIN count and lockout', async () => {
      const adapters = make();
      const sara = player(adapters, { wrongPins: 3, lockedUntil: new Date('2026-09-01T17:01:00Z') });
      await adapters.players.add(sara);

      await adapters.players.clearWrongPins(sara.id);

      expect(await adapters.players.byId(sara.id)).toEqual({ ...sara, wrongPins: 0, lockedUntil: null });
    });

    it('hashes a PIN so that it matches only that PIN, and never the same way twice', async () => {
      const { pins } = make();

      const [first, second] = [await pins.hash('1234'), await pins.hash('1234')];

      expect({
        right: await pins.matches('1234', first),
        wrong: await pins.matches('1235', first),
        salted: first !== second,
      }).toEqual({ right: true, wrong: false, salted: true });
    });
  });
}
