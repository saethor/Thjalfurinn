import type { Intensity, ParentId, PlayerId } from '@thjalfurinn/shared';
import { InvalidSessionRun } from './errors.ts';

/** An Exercise's slug id, as `library` keeps it. An identity: Exercises live in `library`. */
export type ExerciseId = string;

/** One Exercise of a Session Run: how much work was planned and how much was done, in whole seconds. */
export type RanExercise = { exerciseId: ExerciseId; plannedSeconds: number; doneSeconds: number };

/**
 * A finished Session Run's facts, as the device sends them (ADR 0006): no completed flags, no
 * points. The id is made on the device, so sending it again is harmless.
 */
export type SessionRun = {
  id: string;
  player: PlayerId;
  /** The Session it came from: an identity, which may later name a Session that no longer exists. */
  sessionId: string;
  intensity: Intensity;
  /** In the order they were run. Exercises the run never reached have 0 done. */
  exercises: RanExercise[];
  startedAt: Date;
  endedAt: Date;
  /** The device's IANA time zone, which the run's Day is counted in. */
  timeZone: string;
};

/** A Session Run as stored: its facts, the Parent it was recorded under, and its place in the recorded order. */
export type RecordedSessionRun = SessionRun & {
  parent: ParentId;
  /** Server-assigned and increasing: the order runs were recorded in, which awards follow (ADR 0007). */
  sequence: number;
};

/** The same checks the contract makes first, for any caller. Throws `InvalidSessionRun`. */
export function checkSessionRun(run: SessionRun): SessionRun {
  if (run.exercises.length === 0) throw new InvalidSessionRun('A Session Run has at least one Exercise.');
  for (const { plannedSeconds, doneSeconds } of run.exercises) {
    if (!Number.isInteger(plannedSeconds) || plannedSeconds < 1) {
      throw new InvalidSessionRun('Planned work is a whole number of seconds, at least 1.');
    }
    if (!Number.isInteger(doneSeconds) || doneSeconds < 0 || doneSeconds > plannedSeconds) {
      throw new InvalidSessionRun('Done work is a whole number of seconds, from 0 to the planned work.');
    }
  }
  if (Number.isNaN(run.startedAt.getTime()) || Number.isNaN(run.endedAt.getTime())) {
    throw new InvalidSessionRun('A Session Run starts and ends at real instants.');
  }
  if (run.endedAt < run.startedAt) throw new InvalidSessionRun('A Session Run ends after it starts.');
  if (!isTimeZone(run.timeZone)) throw new InvalidSessionRun('The time zone is not an IANA time zone.');
  return run;
}

export function isTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}
