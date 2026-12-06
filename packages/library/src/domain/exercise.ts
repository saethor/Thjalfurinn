import type { Skill } from '@thjalfurinn/shared';

/** An Exercise's stable ASCII slug, such as `tipp` or `skaeri`. Session Runs refer to it (ADR 0009). */
export type ExerciseId = string;

export type ExerciseKind = 'drill' | 'fitnessExercise';

/** Byrjandi, Miðstig or Framhald in the UI. */
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** The Difficulties from easiest to hardest: the order they unlock in, and the order Sessions are listed in. */
export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const satisfies readonly Difficulty[];

/** The harder of two Difficulties. */
export function harder(a: Difficulty, b: Difficulty): Difficulty {
  return DIFFICULTIES.indexOf(a) >= DIFFICULTIES.indexOf(b) ? a : b;
}

/** Text in each language. Icelandic is required and is the fallback; English is added later, in the Admin page. */
export type Localized<T> = { is: T; en?: T };

/** What a Player reads during an Exercise. `why` is told through the Hero. */
export type ExerciseText = { name: string; steps: string[]; why: string };

/** Where an Exercise's Rive animation is: its R2 key (`exercises/<id>.<hash>.riv`, ADR 0022) and state machine. */
export type Animation = { key: string; stateMachine: string };

export type Exercise = {
  id: ExerciseId;
  kind: ExerciseKind;
  difficulty: Difficulty;
  /** One to three, most trained first. */
  skills: Skill[];
  text: Localized<ExerciseText>;
  /** `null` shows the placeholder figure. */
  animation: Animation | null;
  /** Taken out of the library for good, but still readable by the runs that refer to it (ADR 0009). */
  retired: boolean;
};
