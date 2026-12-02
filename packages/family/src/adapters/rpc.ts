import { implement } from '@orpc/server';
import { familyAudience, parentAudience, type SharedContext } from '@thjalfurinn/shared';
import type { FamilyAdapters } from '../application/family-adapters.ts';
import { deviceMode, enterPlayerMode } from '../application/player-mode.ts';
import { createPlayer, setPin, updatePlayer } from '../application/players.ts';
import { familyContract } from '../contract.ts';
import {
  ConsentMissing,
  InvalidPlayerDetails,
  NameTaken,
  NotYourPlayer,
  PinLocked,
  WrongPin,
} from '../domain/errors.ts';
import type { Player } from '../domain/player.ts';

const os = implement(familyContract).$context<SharedContext>();

// The Family context's part of the API contract. A handler catches the domain errors it knows and
// rethrows them as the procedure's typed errors (`errors.X({ data })`); anything else is a 500.
export function createFamilyRouter(adapters: FamilyAdapters) {
  return os.router({
    device: os.device.use(familyAudience).handler(async ({ context }) => {
      const mode = await deviceMode(adapters, context);
      const parentId = context.parent;
      return mode.mode === 'parent'
        ? { ...mode, parentId }
        : { mode: 'player' as const, parentId, player: summary(mode.player) };
    }),

    enterPlayerMode: os.enterPlayerMode.use(familyAudience).handler(async ({ context, input, errors }) => {
      try {
        await enterPlayerMode(adapters, context, input.playerId, input.pin);
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        if (error instanceof WrongPin) throw errors.WrongPin({ data: { attemptsLeft: error.attemptsLeft } });
        if (error instanceof PinLocked) {
          throw errors.PinLocked({ data: { retryAfterSeconds: error.retryAfterSeconds } });
        }
        if (error instanceof InvalidPlayerDetails) throw errors.InvalidPlayerDetails({ message: error.message });
        throw error;
      }
    }),

    players: os.players.use(familyAudience).handler(async ({ context }) => {
      const players = await adapters.players.ofParent(context.parent);
      return players.map(summary);
    }),

    createPlayer: os.createPlayer.use(parentAudience).handler(async ({ context, input, errors }) => {
      try {
        return summary(await createPlayer(adapters, context.parent, input));
      } catch (error) {
        if (error instanceof NameTaken) throw errors.NameTaken();
        if (error instanceof InvalidPlayerDetails) throw errors.InvalidPlayerDetails({ message: error.message });
        if (error instanceof ConsentMissing) throw errors.ConsentMissing();
        throw error;
      }
    }),

    updatePlayer: os.updatePlayer.use(parentAudience).handler(async ({ context, input, errors }) => {
      const { playerId, ...details } = input;
      try {
        return summary(await updatePlayer(adapters, context.parent, playerId, details));
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        if (error instanceof NameTaken) throw errors.NameTaken();
        if (error instanceof InvalidPlayerDetails) throw errors.InvalidPlayerDetails({ message: error.message });
        throw error;
      }
    }),

    setPin: os.setPin.use(parentAudience).handler(async ({ context, input, errors }) => {
      try {
        await setPin(adapters, context.parent, input.playerId, input.pin);
      } catch (error) {
        if (error instanceof NotYourPlayer) throw errors.NotYourPlayer();
        if (error instanceof InvalidPlayerDetails) throw errors.InvalidPlayerDetails({ message: error.message });
        throw error;
      }
    }),
  });
}

/** All a Parent's screens and the Switch Player picker see of a Player. */
function summary({ id, name, number }: Player) {
  return { id, name, number };
}
