import { asc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { LibraryAdapters } from '../../application/library-adapters.ts';
import type { BuiltInSession } from '../../domain/built-in-content.ts';
import type { Exercise } from '../../domain/exercise.ts';
import { type AnimationFilesSource, createAnimationFiles } from '../storage/animation-files.ts';
import { createAnimations } from '../storage/animations.ts';
import { builtInSessions, exercises } from './schema.ts';

/**
 * Library's real adapters, on the connection main.ts opens. `animationsBaseUrl` is the public
 * animations bucket's origin (R2_PUBLIC_BASE_URL), which the `.riv` URLs are built on;
 * `animationFiles` is where the content sync asks whether a file is stored.
 */
export function createLibraryAdapters({
  db,
  animationsBaseUrl,
  animationFiles,
}: {
  db: NodePgDatabase;
  animationsBaseUrl: string;
  animationFiles: AnimationFilesSource;
}): LibraryAdapters {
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
        return rows.map(toSession);
      },
      async byId(id) {
        const [row] = await db.select().from(builtInSessions).where(eq(builtInSessions.id, id));
        return row ? toSession(row) : null;
      },
    },
    animations: createAnimations({ publicBaseUrl: animationsBaseUrl }),
    animationFiles: createAnimationFiles(animationFiles),
  };
}

function toSession({ id, name, exerciseIds }: typeof builtInSessions.$inferSelect): BuiltInSession {
  return { id, name, exerciseIds };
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
