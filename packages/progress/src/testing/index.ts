// Test-only: in-memory fakes and behaviour suites for the Progress context's ports.
import type { PlayerId } from '@thjalfurinn/shared';
import { type Clock, createFakeClock } from '@thjalfurinn/shared/testing';
import type {
  Awards,
  ProgressAdapters,
  RecordedRun,
  RecordedRuns,
  ScoredExercise,
  ScoredExercises,
} from '../application/progress-adapters.ts';
import type { RunAward } from '../domain/standing.ts';

export { describeProgressAdapters } from './progress-adapters-behaviour.ts';

export type ProgressFakes = ProgressAdapters & {
  /** `training`'s Session Runs: a test records them, and each gets the next recorded sequence. */
  sessionRuns: RecordedRuns & { record(player: PlayerId, run: Omit<RecordedRun, 'sequence'>): RecordedRun };
  /** `library`'s Exercises: a test says which the library has. */
  exercises: ScoredExercises & { add(...exercises: ScoredExercise[]): void };
  /** The server's clock: a test sets what "today" is. */
  clock: Clock & { set(at: Date): void };
};

export function createProgressFakes(): ProgressFakes {
  return {
    awards: createFakeAwards(),
    sessionRuns: createFakeSessionRuns(),
    exercises: createFakeExercises(),
    clock: createFakeClock(),
  };
}

export function createFakeAwards(): Awards {
  const awards = new Map<PlayerId, RunAward[]>();
  const lastAwarded = new Map<PlayerId, number>();
  return {
    async ofPlayer(player) {
      return structuredClone(awards.get(player) ?? []);
    },
    async lastAwardedSequence(player) {
      return lastAwarded.get(player) ?? 0;
    },
    async add(player, from, added) {
      if ((lastAwarded.get(player) ?? 0) !== from) return false;
      const last = added.at(-1);
      if (last === undefined) return true;
      awards.set(player, [...(awards.get(player) ?? []), ...structuredClone(added)]);
      lastAwarded.set(player, last.sequence);
      return true;
    },
  };
}

function createFakeSessionRuns(): ProgressFakes['sessionRuns'] {
  const runs: (RecordedRun & { player: PlayerId })[] = [];
  return {
    async recordedAfter(player, sequence) {
      return runs
        .filter((run) => run.player === player && run.sequence > sequence)
        .map(({ player: _player, ...run }) => structuredClone(run));
    },
    record(player, run) {
      const recorded = { ...structuredClone(run), sequence: runs.length + 1 };
      runs.push({ ...recorded, player });
      return recorded;
    },
  };
}

function createFakeExercises(): ProgressFakes['exercises'] {
  const known = new Map<string, ScoredExercise>();
  return {
    async byIds(ids) {
      return [...new Set(ids)].flatMap((id) => {
        const exercise = known.get(id);
        return exercise ? [structuredClone(exercise)] : [];
      });
    },
    add(...exercises) {
      for (const exercise of exercises) known.set(exercise.id, structuredClone(exercise));
    },
  };
}
