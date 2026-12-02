import { systemClock, uuidV7Ids } from '@thjalfurinn/shared';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FamilyAdapters, Players } from '../../application/family-adapters.ts';
import type { Player } from '../../domain/player.ts';
import { scryptPins } from '../pins/scrypt.ts';
import { players } from './schema.ts';

/**
 * Family's real adapters, on the connection main.ts opens. Devices are the auth adapter's, which
 * apps/api wires in.
 */
export function createFamilyAdapters({ db }: { db: NodePgDatabase }): Omit<FamilyAdapters, 'devices'> {
  return { players: createPlayers(db), pins: scryptPins, clock: systemClock, ids: uuidV7Ids };
}

function createPlayers(db: NodePgDatabase): Players {
  return {
    async ofParent(parent) {
      const rows = await db.select().from(players).where(eq(players.parentId, parent)).orderBy(asc(players.id));
      return rows.map(toPlayer);
    },
    async byId(id) {
      const [row] = await db.select().from(players).where(eq(players.id, id));
      return row ? toPlayer(row) : null;
    },
    async add({ parent, ...player }) {
      await db.insert(players).values({ ...player, parentId: parent });
    },
    async changeDetails(id, { name, number }) {
      await db.update(players).set({ name, number }).where(eq(players.id, id));
    },
    async changePin(id, pinHash) {
      await db.update(players).set({ pinHash, wrongPins: 0, lockedUntil: null }).where(eq(players.id, id));
    },
    async countPinAttempt(id, from, to) {
      const changed = await db
        .update(players)
        .set(to)
        .where(
          and(
            eq(players.id, id),
            eq(players.wrongPins, from.wrongPins),
            sql`${players.lockedUntil} is not distinct from ${from.lockedUntil}`,
          ),
        )
        .returning({ id: players.id });
      return changed.length === 1;
    },
    async clearWrongPins(id) {
      await db.update(players).set({ wrongPins: 0, lockedUntil: null }).where(eq(players.id, id));
    },
  };
}

function toPlayer({ parentId, ...row }: typeof players.$inferSelect): Player {
  return { ...row, parent: parentId };
}
