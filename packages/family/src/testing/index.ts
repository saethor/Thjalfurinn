// Test-only: in-memory fakes and behaviour suites for the Family context's ports.
import { type Clock, createFakeClock, createFakeIds } from '@thjalfurinn/shared/testing';
import type { FamilyAdapters, Pins, Players } from '../application/family-adapters.ts';
import type { Player } from '../domain/player.ts';

export { describeFamilyAdapters } from './family-adapters-behaviour.ts';

export type FamilyFakes = FamilyAdapters & { clock: Clock & { set(at: Date): void } };

export function createFamilyFakes(): FamilyFakes {
  return { players: createFakePlayers(), pins: createFakePins(), clock: createFakeClock(), ids: createFakeIds() };
}

function createFakePlayers(): Players {
  // In insertion order, which is creation order.
  const players = new Map<string, Player>();
  const update = (id: string, change: Partial<Player>) => {
    const player = players.get(id);
    if (player) players.set(id, { ...player, ...change });
  };

  return {
    async ofParent(parent) {
      return [...players.values()]
        .filter((player) => player.parent === parent)
        .map((player) => structuredClone(player));
    },
    async byId(id) {
      const player = players.get(id);
      return player ? structuredClone(player) : null;
    },
    async add(player) {
      players.set(player.id, structuredClone(player));
    },
    async changeDetails(id, { name, number }) {
      update(id, { name, number });
    },
    async changePin(id, pinHash) {
      update(id, { pinHash, wrongPins: 0, lockedUntil: null });
    },
  };
}

/** Fast and not secret, but salted like the real one, so two hashes of one PIN differ. */
function createFakePins(): Pins {
  let salt = 0;
  return {
    async hash(pin) {
      salt++;
      return `fake$${salt}$${[...pin].reverse().join('')}`;
    },
    async matches(pin, pinHash) {
      return pinHash.split('$')[2] === [...pin].reverse().join('');
    },
  };
}
