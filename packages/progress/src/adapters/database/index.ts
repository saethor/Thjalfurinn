import { type Skill, systemClock } from '@thjalfurinn/shared';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type {
  Awards,
  OpenedUpToChanges,
  OwnProgressAdapters,
  WeeklyGoals,
} from '../../application/progress-adapters.ts';
import type { RunAward } from '../../domain/standing.ts';
import { openedUpToChanges, players, runAwards, skillAwards, weeklyGoalChanges } from './schema.ts';

/**
 * Progress's real adapters, on the connection main.ts opens. `sessionRuns` and `exercises` are other
 * contexts' published readers, which apps/api wires in.
 */
export function createProgressAdapters({ db }: { db: NodePgDatabase }): OwnProgressAdapters {
  return {
    awards: createAwards(db),
    weeklyGoals: createWeeklyGoals(db),
    openedUpTo: createOpenedUpTo(db),
    clock: systemClock,
  };
}

function createWeeklyGoals(db: NodePgDatabase): WeeklyGoals {
  return {
    async changesOf(player) {
      return await db
        .select({ goal: weeklyGoalChanges.goal, at: weeklyGoalChanges.at, day: weeklyGoalChanges.day })
        .from(weeklyGoalChanges)
        .where(eq(weeklyGoalChanges.playerId, player))
        .orderBy(asc(weeklyGoalChanges.at), asc(weeklyGoalChanges.id));
    },

    async add(player, { goal, at, day }) {
      await db.insert(weeklyGoalChanges).values({ playerId: player, goal, at, day });
    },
  };
}

function createOpenedUpTo(db: NodePgDatabase): OpenedUpToChanges {
  return {
    async latest(player) {
      const [row] = await db
        .select({ openedUpTo: openedUpToChanges.openedUpTo })
        .from(openedUpToChanges)
        .where(eq(openedUpToChanges.playerId, player))
        .orderBy(desc(openedUpToChanges.id))
        .limit(1);
      return row?.openedUpTo ?? 'none';
    },

    async add(player, openedUpTo, at) {
      await db.insert(openedUpToChanges).values({ playerId: player, openedUpTo, at });
    },
  };
}

function createAwards(db: NodePgDatabase): Awards {
  return {
    async ofPlayer(player) {
      const runs = await db
        .select()
        .from(runAwards)
        .where(eq(runAwards.playerId, player))
        .orderBy(asc(runAwards.sequence));
      if (runs.length === 0) return [];
      const points = await db
        .select()
        .from(skillAwards)
        .where(
          inArray(
            skillAwards.runId,
            runs.map((run) => run.runId),
          ),
        )
        .orderBy(asc(skillAwards.position));
      return runs.map(
        ({ runId, sequence, day, dailyCapReached }): RunAward => ({
          runId,
          sequence,
          day,
          dailyCapReached,
          points: new Map(
            points.filter((row) => row.runId === runId).map((row): [Skill, number] => [row.skill, row.points]),
          ),
        }),
      );
    },

    async lastAwardedSequence(player) {
      const [row] = await db.select().from(players).where(eq(players.playerId, player));
      return row?.lastAwardedSequence ?? 0;
    },

    async add(player, from, awards) {
      const last = awards.at(-1);
      if (last === undefined) return true;
      return await db.transaction(async (tx) => {
        const moved =
          from === 0
            ? await tx
                .insert(players)
                .values({ playerId: player, lastAwardedSequence: last.sequence })
                .onConflictDoNothing()
                .returning({ playerId: players.playerId })
            : await tx
                .update(players)
                .set({ lastAwardedSequence: last.sequence })
                .where(and(eq(players.playerId, player), eq(players.lastAwardedSequence, from)))
                .returning({ playerId: players.playerId });
        if (moved.length === 0) return false;

        await tx.insert(runAwards).values(
          awards.map(({ runId, sequence, day, dailyCapReached }) => ({
            runId,
            playerId: player,
            sequence,
            day,
            dailyCapReached,
          })),
        );
        const points = awards.flatMap(({ runId, points }) =>
          [...points].map(([skill, earned], position) => ({ runId, skill, points: earned, position })),
        );
        if (points.length > 0) await tx.insert(skillAwards).values(points);
        return true;
      });
    },
  };
}
