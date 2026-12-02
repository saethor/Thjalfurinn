import {
  SessionRepeatsExerciseBackToBack,
  SessionSizeOutOfRange,
  SessionUsesRetiredExercise,
  SessionUsesUnknownExercise,
} from './errors.ts';
import type { Exercise, ExerciseId, Localized } from './exercise.ts';

/** A built-in Session's stable ASCII slug, such as `fyrsta-aefing`. Session Runs keep it after it's gone (ADR 0009). */
export type SessionId = string;

/** How many Exercises a Session has, at least and at most. */
export const SESSION_SIZE = { min: 1, max: 12 } as const;

/** A Session the Admin built, visible to every Player. */
export type BuiltInSession = {
  id: SessionId;
  name: Localized<string>;
  /** SESSION_SIZE of them, never the same one twice in a row. */
  exerciseIds: ExerciseId[];
};

/** Everything in `content/library/` (ADR 0015). The Sessions are in their display order. */
export type BuiltInContent = {
  exercises: Exercise[];
  sessions: BuiltInSession[];
};

/** Throws the first way a Session breaks the rules for built-in Sessions. */
export function checkSessions(content: BuiltInContent): void {
  const exercises = new Map(content.exercises.map((exercise) => [exercise.id, exercise]));
  for (const session of content.sessions) {
    checkSize(session);
    session.exerciseIds.forEach((exerciseId, index) => {
      const exercise = exercises.get(exerciseId);
      if (!exercise) throw new SessionUsesUnknownExercise(session.id, exerciseId);
      if (exercise.retired) throw new SessionUsesRetiredExercise(session.id, exerciseId);
      if (session.exerciseIds[index - 1] === exerciseId)
        throw new SessionRepeatsExerciseBackToBack(session.id, exerciseId);
    });
  }
}

function checkSize({ id, exerciseIds }: BuiltInSession): void {
  if (exerciseIds.length < SESSION_SIZE.min || exerciseIds.length > SESSION_SIZE.max) {
    throw new SessionSizeOutOfRange(id, exerciseIds.length);
  }
}
