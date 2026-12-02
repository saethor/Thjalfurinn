import { asc, inArray, notInArray, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { LibraryAdapters } from '../../application/library-adapters.ts';
import type { Exercise } from '../../domain/exercise.ts';
import { builtInSessions, exercises } from './schema.ts';

/** Library's real adapters, on the connection main.ts opens. */
export function createLibraryAdapters({ db }: { db: NodePgDatabase }): LibraryAdapters {
  return {
    builtInContent: {
      async storedExerciseIds() {
        const rows = await db.select({ id: exercises.id }).from(exercises);
        return rows.map((row) => row.id);
      },
      async replace(content) {
        await db.transaction(async (tx) => {
          if (content.exercises.length > 0) {
            await tx
              .insert(exercises)
              .values(content.exercises.map(toExerciseRow))
              .onConflictDoUpdate({ target: exercises.id, set: excludedExerciseColumns });
          }
          const ids = content.sessions.map((session) => session.id);
          await tx.delete(builtInSessions).where(ids.length > 0 ? notInArray(builtInSessions.id, ids) : undefined);
          if (content.sessions.length > 0) {
            await tx
              .insert(builtInSessions)
              .values(content.sessions.map((session, position) => ({ ...session, position })))
              .onConflictDoUpdate({ target: builtInSessions.id, set: excludedSessionColumns });
          }
        });
      },
    },
    exercises: {
      async byIds(ids) {
        if (ids.length === 0) return [];
        const rows = await db
          .select()
          .from(exercises)
          .where(inArray(exercises.id, [...ids]));
        return rows.map(toExercise);
      },
    },
    sessions: {
      async inOrder() {
        const rows = await db.select().from(builtInSessions).orderBy(asc(builtInSessions.position));
        return rows.map(({ id, name, exerciseIds }) => ({ id, name, exerciseIds }));
      },
    },
  };
}

const excludedExerciseColumns = {
  kind: sql`excluded.kind`,
  difficulty: sql`excluded.difficulty`,
  skills: sql`excluded.skills`,
  text: sql`excluded.text`,
  animationKey: sql`excluded.animation_key`,
  animationStateMachine: sql`excluded.animation_state_machine`,
  retired: sql`excluded.retired`,
};

const excludedSessionColumns = {
  name: sql`excluded.name`,
  exerciseIds: sql`excluded.exercise_ids`,
  position: sql`excluded.position`,
};

function toExerciseRow({ animation, ...exercise }: Exercise): typeof exercises.$inferInsert {
  return {
    ...exercise,
    animationKey: animation?.key ?? null,
    animationStateMachine: animation?.stateMachine ?? null,
  };
}

function toExercise({ animationKey, animationStateMachine, ...row }: typeof exercises.$inferSelect): Exercise {
  const animation =
    animationKey !== null && animationStateMachine !== null
      ? { key: animationKey, stateMachine: animationStateMachine }
      : null;
  return { ...row, animation };
}
