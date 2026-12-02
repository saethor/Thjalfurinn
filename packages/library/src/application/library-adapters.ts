import type { BuiltInContent, BuiltInSession, SessionId } from '../domain/built-in-content.ts';
import type { Exercise, ExerciseId } from '../domain/exercise.ts';

/** Every port the Library context needs. main.ts passes the real adapters, tests the fakes from `./testing`. */
export type LibraryAdapters = {
  builtInContent: BuiltInContentStore;
  exercises: Exercises;
  sessions: Sessions;
  animations: Animations;
  animationFiles: AnimationFiles;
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
  /** The built-in Session with this id, or null. */
  byId(id: SessionId): Promise<BuiltInSession | null>;
};

/** The public animations bucket (ADR 0013). Animations aren't personal data, so they're served publicly. */
export type Animations = {
  /** The absolute public URL of the `.riv` file at this R2 key. */
  urlOf(key: string): string;
};

/** The animations bucket's files, as the content sync asks about them (ADR 0015). */
export type AnimationFiles = {
  /** Whether a file is stored at this R2 key. */
  exists(key: string): Promise<boolean>;
};
