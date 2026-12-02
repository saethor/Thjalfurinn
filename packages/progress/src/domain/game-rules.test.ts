import type { Skill } from '@thjalfurinn/shared';
import { describe, expect, it } from 'vitest';
import {
  awardRuns,
  type Difficulty,
  isExerciseCompleted,
  isRunCompleted,
  overallRating,
  type Run,
  skillRating,
  tierOf,
} from './game-rules.ts';

const monday = new Date('2026-03-02T17:00:00Z');

function runOn(startedAt: Date, run: Pick<Run, 'intensity' | 'exercises'>): Run {
  return { startedAt, timeZone: 'Atlantic/Reykjavik', ...run };
}

function exercise(difficulty: Difficulty, skills: Skill[]) {
  return { difficulty, skills, plannedSeconds: 40, doneSeconds: 40 };
}

describe('the game rules', () => {
  it('completes an Exercise once at least half its planned work is done', () => {
    expect([29, 30, 31].map((doneSeconds) => isExerciseCompleted({ plannedSeconds: 60, doneSeconds }))).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('counts a Session Run as completed once at least half its Exercises are', () => {
    const done = { plannedSeconds: 60, doneSeconds: 60 };
    const skipped = { plannedSeconds: 60, doneSeconds: 0 };

    expect([
      isRunCompleted({ exercises: [done, skipped, skipped, skipped] }),
      isRunCompleted({ exercises: [done, done, skipped, skipped] }),
    ]).toEqual([false, true]);
  });

  it("earns 12 × Difficulty factor × Intensity multiplier, in full in each of the Exercise's Skills", () => {
    const [easiest, hardest] = awardRuns(
      [
        runOn(monday, { intensity: 'light', exercises: [exercise('beginner', ['BOL'])] }),
        runOn(monday, { intensity: 'hard', exercises: [exercise('advanced', ['REK', 'GAB'])] }),
      ],
      new Map(),
    );

    expect([easiest?.points, hardest?.points]).toEqual([
      new Map([['BOL', 12]]),
      new Map([
        ['REK', 72],
        ['GAB', 72],
      ]),
    ]);
  });

  it('puts a Session Run on the local date it started in its own time zone, even when that is past midnight in UTC', () => {
    const lateEveningInNewYork: Run = {
      startedAt: new Date('2026-03-03T03:30:00Z'),
      timeZone: 'America/New_York',
      intensity: 'medium',
      exercises: [],
    };

    const [award] = awardRuns([lateEveningInNewYork], new Map());

    expect(award?.day).toBe('2026-03-02');
  });

  it('shares the Daily Cap of 300 by runs in the order given, then by Exercises in run order', () => {
    const fiveAdvancedAtErfitt = runOn(monday, {
      intensity: 'hard',
      exercises: (['BOL', 'REK', 'GAB', 'SNE', 'SPY'] as const).map((skill) => exercise('advanced', [skill])),
    });
    const laterThatDay = runOn(monday, { intensity: 'light', exercises: [exercise('beginner', ['VIN'])] });

    const awards = awardRuns([fiveAdvancedAtErfitt, laterThatDay], new Map());

    expect(awards.map(({ points, dailyCapReached }) => ({ points, dailyCapReached }))).toEqual([
      {
        points: new Map([
          ['BOL', 72],
          ['REK', 72],
          ['GAB', 72],
          ['SNE', 72],
          ['SPY', 12],
        ]),
        dailyCapReached: true,
      },
      { points: new Map([['VIN', 0]]), dailyCapReached: true },
    ]);
  });

  it("splits the room left under the Daily Cap evenly across an Exercise's Skills, the remainder to the first", () => {
    const [award] = awardRuns(
      [runOn(monday, { intensity: 'medium', exercises: [exercise('intermediate', ['SNE', 'BOL', 'VIN'])] })],
      new Map([['2026-03-02', 296]]),
    );

    expect(award?.points).toEqual(
      new Map([
        ['SNE', 2],
        ['BOL', 1],
        ['VIN', 1],
      ]),
    );
  });

  it('rates a Skill from 0 on a curve that reaches 99 and stops there', () => {
    expect([0, 1200, 6000, 50_000].map(skillRating)).toEqual([0, 63, 99, 99]);
  });

  it('averages all six Skill Ratings for the Overall Rating, untrained Skills as 0, rounding half up', () => {
    const oneSkillAt99 = new Map<Skill, number>([['BOL', 6000]]);

    expect(overallRating(oneSkillAt99)).toBe(17);
  });

  it("ranks a Player by total Skill Points from Brons to Goðsögn, with the next Tier's threshold until the last", () => {
    expect([0, 999, 1000, 3000, 6000, 10_000, 14_999, 15_000, 99_999].map(tierOf)).toEqual([
      { tier: 'bronze', nextThreshold: 1000 },
      { tier: 'bronze', nextThreshold: 1000 },
      { tier: 'silver', nextThreshold: 3000 },
      { tier: 'gold', nextThreshold: 6000 },
      { tier: 'platinum', nextThreshold: 10_000 },
      { tier: 'diamond', nextThreshold: 15_000 },
      { tier: 'diamond', nextThreshold: 15_000 },
      { tier: 'legend', nextThreshold: null },
      { tier: 'legend', nextThreshold: null },
    ]);
  });
});
