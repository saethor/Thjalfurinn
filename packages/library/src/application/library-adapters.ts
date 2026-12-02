import type { BuiltInContent, BuiltInSession } from '../domain/built-in-content.ts';
import type { Exercise, ExerciseId } from '../domain/exercise.ts';

/** Every port the Library context needs. main.ts passes the real adapters, tests the fakes from `./testing`. */
export type LibraryAdapters = {
  builtInContent: BuiltInContentStore;
  exercises: Exercises;
  sessions: Sessions;
};

/** Where the content sync writes (ADR 0015). */
export type BuiltInContentStore = {
  /** Every Exercise id in the library, Retired ones included. */
  storedExerciseIds(): Promise<ExerciseId[]>;
  /**
   * In one transaction: upserts every Exercise and Session by id, keeps the Sessions' order, and
   * deletes the Sessions that aren't in the content.
   */
  replace(content: BuiltInContent): Promise<void>;
};

export type Exercises = {
  /** The Exercises with these ids, Retired ones included. An unknown id is left out. */
  byIds(ids: readonly ExerciseId[]): Promise<Exercise[]>;
};

export type Sessions = {
  /** The built-in Sessions in their display order. */
  inOrder(): Promise<BuiltInSession[]>;
};
