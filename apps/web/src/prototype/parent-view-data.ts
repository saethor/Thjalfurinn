// PROTOTYPE (#66), throwaway. Stub data and rules for the Parent's view of a Player. Nothing here
// talks to the API: the state panel stands in for the Player's read, and the controls change it here.
import { type Difficulty, difficulties, difficultyName, threshold } from './player-progress-data.ts';

export { type Difficulty, difficulties, difficultyName, threshold };

export type ParentState = {
  screen: 'home' | 'player' | 'goal' | 'difficulty';
  /** Trained Days so far, all time. */
  trainedDays: number;
  /** Trained Days this week. */
  weekDays: number;
  /** The goal this week is judged against: the lowest it had (raising counts from next Monday). */
  weekGoal: number;
  /** The goal as the Parent last set it; above weekGoal means a raise waits for Monday. */
  setGoal: number;
  /** The Parent's stored "opened up to" setting (ADR 0019). */
  openedUpTo: Difficulty;
  weeksMet: number;
};

export const initialState: ParentState = {
  screen: 'player',
  trainedDays: 2,
  weekDays: 2,
  weekGoal: 3,
  setGoal: 3,
  openedUpTo: 'beginner',
  weeksMet: 1,
};

export const scenarios: { name: string; state: Partial<ParentState> }[] = [
  {
    name: 'Nýr leikmaður',
    state: { trainedDays: 0, weekDays: 0, weekGoal: 3, setGoal: 3, openedUpTo: 'beginner', weeksMet: 0 },
  },
  {
    name: 'Einum degi frá Miðstigi',
    state: { trainedDays: 2, weekDays: 2, weekGoal: 3, setGoal: 3, openedUpTo: 'beginner', weeksMet: 1 },
  },
  {
    name: 'Foreldri opnaði Miðstig',
    state: { trainedDays: 1, weekDays: 1, weekGoal: 3, setGoal: 3, openedUpTo: 'intermediate', weeksMet: 0 },
  },
  {
    name: 'Hækkun bíður mánudags',
    state: { trainedDays: 6, weekDays: 2, weekGoal: 3, setGoal: 5, openedUpTo: 'beginner', weeksMet: 2 },
  },
  {
    name: 'Vikan náð, fram úr',
    state: { trainedDays: 8, weekDays: 4, weekGoal: 3, setGoal: 3, openedUpTo: 'beginner', weeksMet: 3 },
  },
  {
    name: 'Allt opið með æfingu',
    state: { trainedDays: 14, weekDays: 1, weekGoal: 4, setGoal: 4, openedUpTo: 'beginner', weeksMet: 9 },
  },
];

const rank = (d: Difficulty) => difficulties.indexOf(d);
export const higher = (a: Difficulty, b: Difficulty) => (rank(a) >= rank(b) ? a : b);

/** The hardest Difficulty training has earned (ADR 0018). */
export function earned(state: ParentState): Difficulty {
  return [...difficulties].reverse().find((d) => state.trainedDays >= threshold[d]) ?? 'beginner';
}

/** The hardest open Difficulty: the higher of training and the Parent's setting (ADR 0019). */
export function openTo(state: ParentState): Difficulty {
  return higher(earned(state), state.openedUpTo);
}

export type DifficultyState = 'earned' | 'opened' | 'locked';
export function difficultyState(state: ParentState, d: Difficulty): DifficultyState {
  if (state.trainedDays >= threshold[d]) return 'earned';
  if (rank(d) <= rank(state.openedUpTo)) return 'opened';
  return 'locked';
}

export const daysLeft = (state: ParentState, d: Difficulty) => Math.max(0, threshold[d] - state.trainedDays);

/** Lowering counts from this week; raising from next Monday. A met week stays met either way. */
export function withGoal(state: ParentState, goal: number): Partial<ParentState> {
  return { setGoal: goal, weekGoal: Math.min(state.weekGoal, goal) };
}

/** A raise waiting for next Monday, or null. */
export const pendingGoal = (state: ParentState) => (state.setGoal > state.weekGoal ? state.setGoal : null);

export const weekMet = (state: ParentState) => state.weekDays >= state.weekGoal;

export const otherPlayers = [{ id: 'sara', name: 'Sara', number: 7, weekDays: 1, weekGoal: 2 }];

export { dayLetters, dayNames, daysAcc, daysWord, weeksAcc, weeksWord, weekShape } from './player-progress-data.ts';

/** How far open, as the Parent's setting reads. */
export const settingName: Record<Difficulty, string> = {
  beginner: 'Bara Byrjandi',
  intermediate: 'Upp í Miðstig',
  advanced: 'Allt opið',
};
