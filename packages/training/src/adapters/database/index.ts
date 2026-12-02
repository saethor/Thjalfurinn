import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { OwnTrainingAdapters, SessionRuns } from '../../application/training-adapters.ts';
import type { RecordedSessionRun, SessionRun } from '../../domain/session-run.ts';
import { sessionRuns } from './schema.ts';

/**
 * Training's real adapters, on the connection main.ts opens. `players` and `exercises` are other
 * contexts' published readers, which apps/api wires in.
 */
export function createTrainingAdapters({ db }: { db: NodePgDatabase }): OwnTrainingAdapters {
  return { sessionRuns: createSessionRuns(db) };
}

function createSessionRuns(db: NodePgDatabase): SessionRuns {
  return {
    async recordOnce({ player, ...run }, parent) {
      return await db.transaction(async (tx) => {
        // One Player's runs take their recorded sequence and commit one at a time, so a run is
        // never committed behind one with a later sequence that `progress` has already awarded.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${player}, 0))`);
        await tx
          .insert(sessionRuns)
          .values({ ...run, playerId: player, parentId: parent })
          .onConflictDoNothing({ target: sessionRuns.id });
        const [held] = await tx
          .select({ parentId: sessionRuns.parentId })
          .from(sessionRuns)
          .where(eq(sessionRuns.id, run.id));
        return held?.parentId ?? parent;
      });
    },
    async ofPlayerRecordedAfter(player, sequence) {
      const rows = await db
        .select()
        .from(sessionRuns)
        .where(and(eq(sessionRuns.playerId, player), gt(sessionRuns.sequence, sequence)))
        .orderBy(asc(sessionRuns.sequence));
      return rows.map(toRecorded);
    },
    async latestStartedBy(player) {
      const [row] = await db
        .select()
        .from(sessionRuns)
        .where(eq(sessionRuns.playerId, player))
        .orderBy(desc(sessionRuns.startedAt))
        .limit(1);
      if (row === undefined) return null;
      const { parent: _parent, sequence: _sequence, ...run } = toRecorded(row);
      return run satisfies SessionRun;
    },
  };
}

function toRecorded({ parentId, playerId, ...row }: typeof sessionRuns.$inferSelect): RecordedSessionRun {
  return { ...row, parent: parentId, player: playerId };
}
