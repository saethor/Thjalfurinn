import type { Clock, ParentId, PlayerId, Skill } from '@thjalfurinn/shared';
import type { Difficulty, Intensity, OpenedUpTo, WeeklyGoalChange } from '../domain/game-rules.ts';
import type { RunAward } from '../domain/standing.ts';

/**
 * Every port the Progress context needs. main.ts passes the real adapters, tests the fakes from
 * `./testing`. `players`, `sessionRuns` and `exercises` read other contexts: apps/api fills them
 * with `family`'s, `training`'s and `library`'s published readers.
 */
export type ProgressAdapters = {
  awards: Awards;
  weeklyGoals: WeeklyGoals;
  openedUpTo: OpenedUpToChanges;
  players: ParentsPlayers;
  sessionRuns: RecordedRuns;
  exercises: ScoredExercises;
  /** The server's clock, for what "today" is. */
  clock: Clock;
};

/** The ports Progress keeps itself: the rest read other contexts. */
export type OwnProgressAdapters = Pick<ProgressAdapters, 'awards' | 'weeklyGoals' | 'openedUpTo' | 'clock'>;

/** The Skill Points each Session Run earned, stored once when it was awarded (ADR 0007). */
export type Awards = {
  /** The Player's awards, in recorded order. */
  ofPlayer(player: PlayerId): Promise<RunAward[]>;
  /** The recorded sequence of the Player's last awarded run, or 0 before their first. */
  lastAwardedSequence(player: PlayerId): Promise<number>;
  /**
   * Stores the awards and moves the Player's last awarded sequence on to the last of them, in one
   * transaction, only if it is still `from`: two catch-ups at once can't award a run twice. Says
   * whether it did.
   */
  add(player: PlayerId, from: number, awards: readonly RunAward[]): Promise<boolean>;
};

/** The Parents' changes of each Player's Weekly Goal, kept append-only. Player data (ADR 0017). */
export type WeeklyGoals = {
  /** The Player's Weekly Goal changes, in the order they were made. */
  changesOf(player: PlayerId): Promise<WeeklyGoalChange[]>;
  /** Stores a change as the Player's latest. */
  add(player: PlayerId, change: WeeklyGoalChange): Promise<void>;
};

/** The Parents' "opened up to" changes, kept append-only (ADR 0019). Player data (ADR 0017). */
export type OpenedUpToChanges = {
  /** The Player's latest setting, or `none` before any change. */
  latest(player: PlayerId): Promise<OpenedUpTo>;
  /** Stores a change, made at `at`. */
  add(player: PlayerId, openedUpTo: OpenedUpTo, at: Date): Promise<void>;
};

/** `family`'s Players of a Parent. */
export type ParentsPlayers = {
  /** The ids of the Parent's Players, oldest first. */
  ofParent(parent: ParentId): Promise<PlayerId[]>;
};

/** A Session Run as `training` recorded it: the facts the rules need, and its recorded sequence. */
export type RecordedRun = {
  id: string;
  sequence: number;
  intensity: Intensity;
  exercises: readonly { exerciseId: string; plannedSeconds: number; doneSeconds: number }[];
  startedAt: Date;
  timeZone: string;
};

/** `training`'s Session Runs of a Player recorded after a sequence number. */
export type RecordedRuns = {
  /** The Player's runs recorded after `sequence`, in recorded order. */
  recordedAfter(player: PlayerId, sequence: number): Promise<RecordedRun[]>;
};

/** What the rules need of an Exercise. */
export type ScoredExercise = { id: string; difficulty: Difficulty; skills: Skill[] };

/** `library`'s Exercises by ids. */
export type ScoredExercises = {
  /** The Exercises with these ids, Retired ones included. */
  byIds(ids: readonly string[]): Promise<ScoredExercise[]>;
};
