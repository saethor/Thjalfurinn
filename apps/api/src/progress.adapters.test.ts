import { createFamilyAdapters } from '@thjalfurinn/family';
import { createProgressAdapters } from '@thjalfurinn/progress';
import { describeParentsPlayers, describeProgressAdapters } from '@thjalfurinn/progress/testing';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { afterAll } from 'vitest';
import { parentsPlayers } from './router.ts';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(async () => await pool.end());

describeProgressAdapters('Progress on Postgres', () => createProgressAdapters({ db: drizzle({ client: pool }) }));

describeParentsPlayers("Progress reading family's Players on Postgres", () => {
  const family = createFamilyAdapters({ db: drizzle({ client: pool }) });
  return {
    players: parentsPlayers(family),
    async addPlayer(parent) {
      const id = family.ids.next();
      await family.players.add({
        id,
        parent,
        name: `Sara ${id}`,
        number: 7,
        pinHash: 'hash-of-1234',
        consentedAt: new Date('2026-09-01T17:00:00Z'),
        wrongPins: 0,
        lockedUntil: null,
      });
      return id;
    },
  };
});
