import { type Skill, skills } from '@thjalfurinn/shared';
import { type Day, overallRating, skillRating, type Tier, tierOf } from './game-rules.ts';

/** One Session Run's award as stored: never recomputed (ADR 0007). */
export type RunAward = {
  runId: string;
  /** The run's recorded sequence, which awards follow. */
  sequence: number;
  day: Day;
  /** Skill Points per Skill, in the order its completed Exercises list them. Skills that earned 0 are left out. */
  points: ReadonlyMap<Skill, number>;
  /** The run's Day reached the Daily Cap with this run. */
  dailyCapReached: boolean;
};

/** Where a Player stands after some awards: derived on read, never stored (ADR 0008). */
export type Standing = {
  /** All six Skills, in their fixed order, untrained ones with 0. */
  skills: { skill: Skill; points: number; rating: number }[];
  overallRating: number;
  totalPoints: number;
  tier: Tier;
  /** The total Skill Points that reach the next Tier, or null at Goðsögn. */
  nextThreshold: number | null;
};

export function standingAfter(awards: readonly RunAward[]): Standing {
  const pointsBySkill = new Map<Skill, number>();
  for (const award of awards) {
    for (const [skill, points] of award.points) pointsBySkill.set(skill, (pointsBySkill.get(skill) ?? 0) + points);
  }
  const totalPoints = [...pointsBySkill.values()].reduce((total, points) => total + points, 0);
  return {
    skills: skills.map((skill) => {
      const points = pointsBySkill.get(skill) ?? 0;
      return { skill, points, rating: skillRating(points) };
    }),
    overallRating: overallRating(pointsBySkill),
    totalPoints,
    ...tierOf(totalPoints),
  };
}

/** What each Day has earned from these awards. */
export function earnedByDay(awards: readonly RunAward[]): Map<Day, number> {
  const earned = new Map<Day, number>();
  for (const award of awards) {
    const points = [...award.points.values()].reduce((total, each) => total + each, 0);
    earned.set(award.day, (earned.get(award.day) ?? 0) + points);
  }
  return earned;
}
