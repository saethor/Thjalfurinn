// Test-only: in-memory fakes and behaviour suites for the Library context's ports.
import { createAnimations } from '../adapters/storage/animations.ts';
import type { LibraryAdapters } from '../application/library-adapters.ts';
import type { BuiltInSession } from '../domain/built-in-content.ts';
import type { Exercise } from '../domain/exercise.ts';

export { describeAnimationFiles } from './animation-files-behaviour.ts';
export { describeLibraryAdapters } from './library-adapters-behaviour.ts';

/** `animationKeys`: the files the fake animations bucket holds. */
export function createLibraryFakes({
  animationKeys = [],
}: {
  animationKeys?: readonly string[];
} = {}): LibraryAdapters {
  const stored = new Set(animationKeys);
  const exercises = new Map<string, Exercise>();
  let sessions: BuiltInSession[] = [];

  return {
    builtInContent: {
      async storedExerciseIds() {
        return [...exercises.keys()];
      },
      async replace(content) {
        for (const exercise of content.exercises) exercises.set(exercise.id, structuredClone(exercise));
        sessions = structuredClone(content.sessions);
      },
    },
    exercises: {
      async byIds(ids) {
        return [...new Set(ids)].flatMap((id) => {
          const exercise = exercises.get(id);
          return exercise ? [structuredClone(exercise)] : [];
        });
      },
    },
    sessions: {
      async inOrder() {
        return structuredClone(sessions);
      },
      async byId(id) {
        const session = sessions.find((each) => each.id === id);
        return session ? structuredClone(session) : null;
      },
    },
    animations: createAnimations({ publicBaseUrl: 'https://animations.example' }),
    animationFiles: {
      async exists(key) {
        return stored.has(key);
      },
    },
  };
}
