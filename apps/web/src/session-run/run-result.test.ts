import { describe, expect, it } from 'vitest';
import { type AwardedRun, scoringChanges } from './run-result.ts';

const ratings = (BOL: number, REK: number, GAB: number) =>
  [
    { skill: 'BOL', rating: BOL },
    { skill: 'REK', rating: REK },
    { skill: 'GAB', rating: GAB },
    { skill: 'SNE', rating: 0 },
    { skill: 'SPY', rating: 0 },
    { skill: 'VIN', rating: 0 },
  ] as const;

function awarded(change: Partial<AwardedRun>): AwardedRun {
  return {
    status: 'awarded',
    points: [],
    dailyCapReached: false,
    before: { skillRatings: [...ratings(10, 20, 0)], overallRating: 5, tier: 'bronze' },
    after: { skillRatings: [...ratings(10, 20, 0)], overallRating: 5, tier: 'bronze' },
    opened: null,
    weekMet: null,
    ...change,
  };
}

describe('what the scoring screen shows changed', () => {
  it('adds up the Skill Points, and shows "+N" only on Skill Ratings that rose', () => {
    const result = awarded({
      points: [
        { skill: 'REK', points: 36 },
        { skill: 'GAB', points: 36 },
        { skill: 'BOL', points: 6 },
      ],
      after: { skillRatings: [...ratings(10, 22, 3)], overallRating: 6, tier: 'bronze' },
    });

    expect(scoringChanges(result)).toMatchObject({
      total: 78,
      risen: [
        { skill: 'REK', rating: 22, by: 2 },
        { skill: 'GAB', rating: 3, by: 3 },
      ],
      overall: { rating: 6, by: 1 },
      newTier: null,
    });
  });

  it('names the new Tier only when the run crossed a threshold', () => {
    const crossed = awarded({ after: { skillRatings: [...ratings(10, 20, 0)], overallRating: 5, tier: 'silver' } });

    expect([scoringChanges(crossed).newTier, scoringChanges(awarded({})).newTier]).toEqual(['silver', null]);
  });
});
