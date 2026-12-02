// Test-only: in-memory fakes and behaviour suites for the Family context's ports.

import type { DeviceId, PlayerId } from '@thjalfurinn/shared';
import { type Clock, createFakeClock, createFakeIds } from '@thjalfurinn/shared/testing';
import type { Devices, FamilyAdapters, Pins, Players } from '../application/family-adapters.ts';
import type { Player } from '../domain/player.ts';

export { describeFamilyAdapters } from './family-adapters-behaviour.ts';

export type FamilyFakes = FamilyAdapters & {
  clock: Clock & { set(at: Date): void };
  devices: FakeDevices;
};

/** Devices in memory. A test reads the Player each device is in Player Mode for, as apps/api does. */
export type FakeDevices = Devices & { activePlayerOn(device: DeviceId): PlayerId | null };

export function createFamilyFakes(): FamilyFakes {
  return {
    players: createFakePlayers(),
    pins: createFakePins(),
    devices: createFakeDevices(),
    clock: createFakeClock(),
    ids: createFakeIds(),
  };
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
    async countPinAttempt(id, from, to) {
      const player = players.get(id);
      if (
        player === undefined ||
        player.wrongPins !== from.wrongPins ||
        player.lockedUntil?.getTime() !== from.lockedUntil?.getTime()
      ) {
        return false;
      }
      update(id, to);
      return true;
    },
    async clearWrongPins(id) {
      update(id, { wrongPins: 0, lockedUntil: null });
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

function createFakeDevices(): FakeDevices {
  const activePlayers = new Map<DeviceId, PlayerId>();
  return {
    async enterPlayerMode(device, player) {
      activePlayers.set(device, player);
    },
    activePlayerOn: (device) => activePlayers.get(device) ?? null,
  };
}
