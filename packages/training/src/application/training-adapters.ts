import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import type { ExerciseId, RecordedSessionRun, SessionRun } from '../domain/session-run.ts';

/**
 * Every port the Training context needs. main.ts passes the real adapters, tests the fakes from
 * `./testing`. `players` and `exercises` read other contexts: apps/api fills them with `family`'s
 * and `library`'s published readers.
 */
export type TrainingAdapters = {
  sessionRuns: SessionRuns;
  players: ParentsPlayers;
  exercises: KnownExercises;
};

/** The ports Training keeps itself: the rest read other contexts. */
export type OwnTrainingAdapters = Pick<TrainingAdapters, 'sessionRuns'>;

export type SessionRuns = {
  /**
   * Records the run under the Parent with the next recorded sequence, unless a run with its id is
   * already recorded, in which case nothing changes. Answers the Parent the id is recorded under:
   * this one, or whoever's run had it first.
   */
  recordOnce(run: SessionRun, parent: ParentId): Promise<ParentId>;
  /** The Player's runs recorded after `sequence`, in recorded order. */
  ofPlayerRecordedAfter(player: PlayerId, sequence: number): Promise<RecordedSessionRun[]>;
  /** The Player's run that started last, or null before their first. */
  latestStartedBy(player: PlayerId): Promise<SessionRun | null>;
};

/** `family`'s Players of a Parent. */
export type ParentsPlayers = {
  ofParent(parent: ParentId): Promise<PlayerId[]>;
};

/** `library`'s Exercises by ids. */
export type KnownExercises = {
  /** Which of these ids are Exercises in the library, Retired ones included. */
  existing(ids: readonly ExerciseId[]): Promise<ExerciseId[]>;
};
