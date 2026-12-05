import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import type { Skill } from '@thjalfurinn/shared/contract';

/** `progress.runResult`'s answer. */
export type RunResult = Awaited<ReturnType<ContractRouterClient<Contract>['progress']['runResult']>>;
export type AwardedRun = Extract<RunResult, { status: 'awarded' }>;
export type Tier = AwardedRun['after']['tier'];

/** What changed with this run, as the scoring screen shows it (ADR 0008). */
export type ScoringChanges = {
  /** The Skill Points the run earned across all Skills. */
  total: number;
  /** The Skill Ratings that went up, with their new value and by how much. Never one that stayed. */
  risen: { skill: Skill; rating: number; by: number }[];
  overall: { rating: number; by: number };
  /** The Tier reached, only when the run crossed a threshold. */
  newTier: Tier | null;
};

export function scoringChanges({ points, before, after }: AwardedRun): ScoringChanges {
  const ratingBefore = new Map(before.skillRatings.map(({ skill, rating }) => [skill, rating]));
  return {
    total: points.reduce((sum, each) => sum + each.points, 0),
    risen: after.skillRatings.flatMap(({ skill, rating }) => {
      const by = rating - (ratingBefore.get(skill) ?? 0);
      return by > 0 ? [{ skill, rating, by }] : [];
    }),
    overall: { rating: after.overallRating, by: after.overallRating - before.overallRating },
    newTier: after.tier === before.tier ? null : after.tier,
  };
}

/** Where the scoring screen's run is on its way to a result. */
export type ResultSoFar = {
  /** The run while it still waits in the Outbox. */
  waiting: { status: 'waiting' | 'failed'; failures: number } | undefined;
  result: RunResult | undefined;
  /** Asking for the result failed. */
  resultFailed: boolean;
  online: boolean;
};

/**
 * Whether the scoring screen holds back its album sheet for the run's result: online, until the run
 * is awarded, so a run that opened a Difficulty shows that first (ADR 0020). Offline, or once
 * sending or reading the result has failed, nothing waits: the sheet shows without the points.
 */
export function awaitsResult({ waiting, result, resultFailed, online }: ResultSoFar): boolean {
  if (!online || resultFailed || result?.status === 'awarded') return false;
  return waiting === undefined || (waiting.status === 'waiting' && waiting.failures === 0);
}
