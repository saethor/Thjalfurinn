import { type Skill, skills } from '@thjalfurinn/shared';

// The game rules (ADRs 0006–0008): pure functions of Session Run facts. Every number lives in this block.

/** An Exercise is completed once done work reaches this share of its planned work. */
export const EXERCISE_COMPLETED_AT = 1 / 2;
/** A Session Run is completed once this share of its Exercises are. */
export const RUN_COMPLETED_AT = 1 / 2;

/** Skill Points per completed Exercise, per Skill, before the Difficulty factor and Intensity multiplier. */
export const POINTS_PER_DIFFICULTY_STEP = 12;
export const DIFFICULTY_FACTOR = { beginner: 1, intermediate: 2, advanced: 3 } as const;
/** Létt, Miðlungs, Erfitt. */
export const INTENSITY_MULTIPLIER = { light: 1, medium: 1.5, hard: 2 } as const;

/** The most Skill Points a Player earns in one Day, across all Skills. */
export const DAILY_CAP = 300;

/** Skill Rating = min(MAX, floor(100 × (1 − e^(−points / RATING_CURVE_POINTS)))). */
export const RATING_CURVE_POINTS = 1200;
export const MAX_SKILL_RATING = 99;
/** The Overall Rating averages this many Skill Ratings: all of `shared`'s Skills, untrained ones as 0. */
export const SKILL_COUNT = skills.length;

/** Tiers by the total Skill Points that reach them, lowest first: Brons, Silfur, Gull, Platína, Demantur, Goðsögn. */
export const TIER_THRESHOLDS = [
  { tier: 'bronze', from: 0 },
  { tier: 'silver', from: 1000 },
  { tier: 'gold', from: 3000 },
  { tier: 'platinum', from: 6000 },
  { tier: 'diamond', from: 10_000 },
  { tier: 'legend', from: 15_000 },
] as const;

/**
 * The Difficulties above Byrjandi by the Trained Days that open them, in order (ADR 0018). Byrjandi is
 * always open. Tune these only if no Player loses a Difficulty they already have open.
 */
export const UNLOCK_THRESHOLDS = [
  { difficulty: 'intermediate', from: 3 },
  { difficulty: 'advanced', from: 10 },
] as const;

/** The Weekly Goal: the Trained Days a Player should have in a week, every Player's until a Parent sets it. */
export const DEFAULT_WEEKLY_GOAL = 3;
/** The Weekly Goals a Parent can set: in its own file, so the contract can carry it to apps/web. */
export { WEEKLY_GOAL_RANGE } from './weekly-goal-range.ts';

export type Tier = (typeof TIER_THRESHOLDS)[number]['tier'];
export type Difficulty = keyof typeof DIFFICULTY_FACTOR;
export type Intensity = keyof typeof INTENSITY_MULTIPLIER;
/**
 * A Parent's "opened up to" setting (ADR 0019): nothing above Byrjandi, Miðstig, or Framhald (which
 * opens Miðstig with it).
 */
export type OpenedUpTo = 'none' | 'intermediate' | 'advanced';

/** The Difficulties, easiest first. */
const DIFFICULTIES: readonly Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const rank = (difficulty: Difficulty) => DIFFICULTIES.indexOf(difficulty);

export interface RunExercise {
  plannedSeconds: number;
  doneSeconds: number;
}

/** A Session Run's facts joined with its Exercises' Difficulty and Skills, as the rules need them. */
export interface Run {
  startedAt: Date;
  /** The device's IANA time zone. */
  timeZone: string;
  intensity: Intensity;
  exercises: readonly (RunExercise & { difficulty: Difficulty; skills: readonly Skill[] })[];
}

/** A Day as an ISO local date, `YYYY-MM-DD`. */
export type Day = string;

/** One run's award: Skill Points per Skill, in the order its completed Exercises list them. */
export interface Award {
  day: Day;
  points: ReadonlyMap<Skill, number>;
  /** The run's Day has reached the Daily Cap. */
  dailyCapReached: boolean;
}

export function isExerciseCompleted(exercise: RunExercise): boolean {
  return exercise.doneSeconds >= exercise.plannedSeconds * EXERCISE_COMPLETED_AT;
}

export function isRunCompleted(run: { exercises: readonly RunExercise[] }): boolean {
  const completed = run.exercises.filter(isExerciseCompleted).length;
  return completed >= run.exercises.length * RUN_COMPLETED_AT;
}

/**
 * Awards each run once, in the order given, against what each Day has already earned (`earnedByDay`, from earlier
 * awards). The Daily Cap is shared by the runs in that order, then by Exercises in run order.
 */
export function awardRuns(runs: readonly Run[], earnedByDay: ReadonlyMap<Day, number>): Award[] {
  const earned = new Map(earnedByDay);
  return runs.map((run) => {
    const day = dayOf(run);
    const points = new Map<Skill, number>();
    let earnedOnDay = earned.get(day) ?? 0;
    for (const exercise of run.exercises.filter(isExerciseCompleted)) {
      const full =
        POINTS_PER_DIFFICULTY_STEP * DIFFICULTY_FACTOR[exercise.difficulty] * INTENSITY_MULTIPLIER[run.intensity];
      const shares = shareOfRoom(full, exercise.skills.length, DAILY_CAP - earnedOnDay);
      exercise.skills.forEach((skill, index) => {
        const share = shares[index] ?? 0;
        points.set(skill, (points.get(skill) ?? 0) + share);
        earnedOnDay += share;
      });
    }
    earned.set(day, earnedOnDay);
    return { day, points, dailyCapReached: earnedOnDay >= DAILY_CAP };
  });
}

/** Each Skill's points from one Exercise: the full points in each, or the room left split evenly across them. */
function shareOfRoom(full: number, skillCount: number, room: number): number[] {
  if (full * skillCount <= room) return Array.from({ length: skillCount }, () => full);
  const left = Math.max(0, room);
  const even = Math.floor(left / skillCount);
  return Array.from({ length: skillCount }, (_, index) => (index === 0 ? left - even * (skillCount - 1) : even));
}

/** The local date of the run's start instant in the run's own time zone. */
export function dayOf(run: Pick<Run, 'startedAt' | 'timeZone'>): Day {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: run.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(run.startedAt);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** A Skill's 0–99 rating from the Player's total Skill Points in it. */
export function skillRating(points: number): number {
  return Math.min(MAX_SKILL_RATING, Math.floor(100 * (1 - Math.exp(-points / RATING_CURVE_POINTS))));
}

/** The average of all six Skill Ratings, untrained Skills (absent from the map) as 0, rounded half up. */
export function overallRating(pointsBySkill: ReadonlyMap<Skill, number>): number {
  const sum = [...pointsBySkill.values()].reduce((total, points) => total + skillRating(points), 0);
  return Math.floor(sum / SKILL_COUNT + 1 / 2);
}

/** What the Trained Days need of a run: when and where it started, and its Exercises. */
export type TrainingRun = Pick<Run, 'startedAt' | 'timeZone'> & { exercises: readonly RunExercise[] };

/**
 * The Player's Trained Days: the Days with at least one completed run, each run on its own Day, in any
 * order. The Daily Cap plays no part.
 */
export function trainedDays(runs: readonly TrainingRun[]): Set<Day> {
  return new Set(runs.filter(isRunCompleted).map(dayOf));
}

/** The next Difficulty training hasn't opened: the Trained Days that open it, and those its span starts at. */
export type NextDifficulty = { difficulty: Difficulty; threshold: number; spanFrom: number };

/**
 * What training has opened with this many Trained Days: the highest open Difficulty, and the next one
 * with its span (`null` once Framhald is open). Framhald's span starts at Miðstig's threshold.
 */
export function openedByTraining(days: number): { open: Difficulty; next: NextDifficulty | null } {
  let open: Difficulty = 'beginner';
  let spanFrom = 0;
  for (const { difficulty, from } of UNLOCK_THRESHOLDS) {
    if (days < from) return { open, next: { difficulty, threshold: from, spanFrom } };
    open = difficulty;
    spanFrom = from;
  }
  return { open, next: null };
}

/** The Trained Days that open each Difficulty above Byrjandi. */
export function unlockThresholds(): { intermediate: number; advanced: number } {
  const [intermediate, advanced] = UNLOCK_THRESHOLDS;
  return { intermediate: intermediate.from, advanced: advanced.from };
}

/** The highest Difficulty a Parent's setting opens: Byrjandi is always open. */
function openedBy(openedUpTo: OpenedUpTo): Difficulty {
  return openedUpTo === 'none' ? 'beginner' : openedUpTo;
}

/**
 * The open Difficulties (ADR 0019): the higher of what training opened with this many Trained Days and
 * the Parent's setting. The next is the next locked one, with its span as training counts it.
 */
export function openDifficulties(
  days: number,
  openedUpTo: OpenedUpTo,
): { open: Difficulty; next: NextDifficulty | null } {
  const earned = openedByTraining(days).open;
  const open = rank(earned) >= rank(openedBy(openedUpTo)) ? earned : openedBy(openedUpTo);
  let spanFrom = 0;
  for (const { difficulty, from } of UNLOCK_THRESHOLDS) {
    if (rank(difficulty) > rank(open)) return { open, next: { difficulty, threshold: from, spanFrom } };
    spanFrom = from;
  }
  return { open, next: null };
}

/**
 * The Monday of the Monday–Sunday week a Day falls in. A Day is already local to its run's time zone,
 * so its week needs no time zone of its own.
 */
export function mondayOf(day: Day): Day {
  const date = new Date(`${day}T00:00:00Z`);
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - sinceMonday);
  return date.toISOString().slice(0, 10);
}

/** A week's Trained Days, by its Monday. */
export function trainedDaysByWeek(days: ReadonlySet<Day>): Map<Day, Day[]> {
  const weeks = new Map<Day, Day[]>();
  for (const day of [...days].sort()) {
    const monday = mondayOf(day);
    weeks.set(monday, [...(weeks.get(monday) ?? []), day]);
  }
  return weeks;
}

/** A week is met when its Trained Days reach its goal. */
export function isWeekMet(trainedDaysInWeek: number, goal: number): boolean {
  return trainedDaysInWeek >= goal;
}

/** The number of met weeks, all-time: derived from the Trained Days and each week's goal, never stored. */
export function weeksMet(days: ReadonlySet<Day>, goalOf: (monday: Day) => number): number {
  return [...trainedDaysByWeek(days)].filter(([monday, inWeek]) => isWeekMet(inWeek.length, goalOf(monday))).length;
}

/** A Parent's change of a Player's Weekly Goal: the goal, when, and the Day it was made on in their device's time zone. */
export type WeeklyGoalChange = { goal: number; at: Date; day: Day };

/** The Player's Weekly Goal now: the latest change, or the default with none. */
export function currentWeeklyGoal(changes: readonly WeeklyGoalChange[]): number {
  return changes.at(-1)?.goal ?? DEFAULT_WEEKLY_GOAL;
}

/**
 * The goal of the week starting `monday`, from the Player's changes in the order they were made: the
 * lowest of the goal in effect at its Monday and every goal set during it. So lowering counts this
 * week, raising counts from next Monday, and a week keeps its goal whatever is set after it.
 */
export function weeklyGoalOf(changes: readonly WeeklyGoalChange[], monday: Day): number {
  const atMonday = currentWeeklyGoal(changes.filter(({ day }) => day < monday));
  const during = changes.filter(({ day }) => mondayOf(day) === monday).map(({ goal }) => goal);
  return Math.min(atMonday, ...during);
}

/**
 * The Difficulty training opened with a run, worked out like a Tier change (ADR 0020): open with the
 * runs recorded before it and with it, compared. `null` when it opened nothing, or when the Parent's
 * setting already opens it: a Parent's unlock is never a run's (ADR 0019).
 */
export function openedWith(
  before: readonly TrainingRun[],
  run: TrainingRun,
  openedUpTo: OpenedUpTo,
): Difficulty | null {
  const was = openedByTraining(trainedDays(before).size).open;
  const is = openedByTraining(trainedDays([...before, run]).size).open;
  return is === was || rank(is) <= rank(openedBy(openedUpTo)) ? null : is;
}

/**
 * The week a run met, by its Monday, worked out like `openedWith`: the run's Day is a new Trained Day,
 * and with it the week's Trained Days first reach `goalOf` its Monday. `null` otherwise, so a second
 * run that Day, or any run after the week was met, meets nothing. A late run can meet a week that has
 * ended. Meeting the week earns no Skill Points.
 */
export function weekMetWith(
  before: readonly TrainingRun[],
  run: TrainingRun,
  goalOf: (monday: Day) => number,
): Day | null {
  if (!isRunCompleted(run)) return null;
  const day = dayOf(run);
  const days = trainedDays(before);
  if (days.has(day)) return null;
  const monday = mondayOf(day);
  const inWeek = trainedDaysByWeek(days).get(monday)?.length ?? 0;
  const goal = goalOf(monday);
  return !isWeekMet(inWeek, goal) && isWeekMet(inWeek + 1, goal) ? monday : null;
}

/** The Tier a total of Skill Points reaches, and the total that reaches the next one (`null` at Goðsögn). */
export function tierOf(totalPoints: number): { tier: Tier; nextThreshold: number | null } {
  const next = TIER_THRESHOLDS.findIndex(({ from }) => from > totalPoints);
  const reached = next === -1 ? TIER_THRESHOLDS.length - 1 : next - 1;
  return {
    tier: TIER_THRESHOLDS[reached]?.tier ?? 'bronze',
    nextThreshold: next === -1 ? null : (TIER_THRESHOLDS[next]?.from ?? null),
  };
}
