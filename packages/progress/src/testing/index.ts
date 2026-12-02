// Test-only: in-memory fakes and behaviour suites for the Progress context's ports.
import type { ParentId, PlayerId } from '@thjalfurinn/shared';
import { type Clock, createFakeClock } from '@thjalfurinn/shared/testing';
import type {
  Awards,
  OpenedUpToChanges,
  ParentsPlayers,
  ProgressAdapters,
  RecordedRun,
  RecordedRuns,
  ScoredExercise,
  ScoredExercises,
  WeeklyGoals,
} from '../application/progress-adapters.ts';
import type { OpenedUpTo, WeeklyGoalChange } from '../domain/game-rules.ts';
import type { RunAward } from '../domain/standing.ts';

export { describeParentsPlayers, describeProgressAdapters } from './progress-adapters-behaviour.ts';

export type ProgressFakes = ProgressAdapters & {
  /** `family`'s Players of a Parent: a test says whose Players there are. */
  players: ParentsPlayers & { add(parent: ParentId, ...players: PlayerId[]): void };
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
    weeklyGoals: createFakeWeeklyGoals(),
    openedUpTo: createFakeOpenedUpTo(),
    players: createFakePlayers(),
    sessionRuns: createFakeSessionRuns(),
    exercises: createFakeExercises(),
    clock: createFakeClock(),
  };
}

export function createFakeOpenedUpTo(): OpenedUpToChanges {
  const changes = new Map<PlayerId, { openedUpTo: OpenedUpTo; at: Date }[]>();
  return {
    async latest(player) {
      return changes.get(player)?.at(-1)?.openedUpTo ?? 'none';
    },
    async add(player, openedUpTo, at) {
      changes.set(player, [...(changes.get(player) ?? []), { openedUpTo, at }]);
    },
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

export function createFakeWeeklyGoals(): WeeklyGoals {
  const changes = new Map<PlayerId, WeeklyGoalChange[]>();
  return {
    async changesOf(player) {
      return structuredClone(changes.get(player) ?? []);
    },
    async add(player, change) {
      changes.set(player, [...(changes.get(player) ?? []), structuredClone(change)]);
    },
  };
}

export function createFakePlayers(): ProgressFakes['players'] {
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
