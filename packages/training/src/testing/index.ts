// Test-only: in-memory fakes and behaviour suites for the Training context's ports.
import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import type {
  KnownExercises,
  ParentsPlayers,
  SessionRuns,
  TrainingAdapters,
} from '../application/training-adapters.ts';
import type { ExerciseId, RecordedSessionRun } from '../domain/session-run.ts';

export { describeTrainingAdapters } from './training-adapters-behaviour.ts';

export type TrainingFakes = TrainingAdapters & {
  /** `family`'s Players of a Parent: a test says whose Players there are. */
  players: ParentsPlayers & { add(parent: ParentId, ...players: PlayerId[]): void };
  /** `library`'s Exercises: a test says which ids the library has. */
  exercises: KnownExercises & { add(...ids: ExerciseId[]): void };
};

export function createTrainingFakes(): TrainingFakes {
  return { sessionRuns: createFakeSessionRuns(), players: createFakePlayers(), exercises: createFakeExercises() };
}

export function createFakeSessionRuns(): SessionRuns {
  const runs = new Map<string, RecordedSessionRun>();
  return {
    async recordOnce(run, parent) {
      const held = runs.get(run.id);
      if (held) return held.parent;
      runs.set(run.id, structuredClone({ ...run, parent, sequence: runs.size + 1 }));
      return parent;
    },
    async ofPlayerRecordedAfter(player, sequence) {
      return [...runs.values()]
        .filter((run) => run.player === player && run.sequence > sequence)
        .map((run) => structuredClone(run));
    },
    async latestStartedBy(player) {
      const latest = [...runs.values()]
        .filter((run) => run.player === player)
        .reduce<RecordedSessionRun | null>(
          (last, run) => (last === null || run.startedAt > last.startedAt ? run : last),
          null,
        );
      if (latest === null) return null;
      const { parent: _parent, sequence: _sequence, ...run } = structuredClone(latest);
      return run;
    },
  };
}

function createFakePlayers(): TrainingFakes['players'] {
  const players = new Map<ParentId, PlayerId[]>();
  return {
    async ofParent(parent) {
      return [...(players.get(parent) ?? [])];
    },
    add(parent, ...added) {
      players.set(parent, [...(players.get(parent) ?? []), ...added]);
    },
  };
}

function createFakeExercises(): TrainingFakes['exercises'] {
  const known = new Set<ExerciseId>();
  return {
    async existing(ids) {
      return [...new Set(ids)].filter((id) => known.has(id));
    },
    add(...ids) {
      for (const id of ids) known.add(id);
    },
  };
}
