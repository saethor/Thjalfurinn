import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import type { Difficulty } from '../i18n/difficulty-names.ts';

/** `progress.scoreboard`'s answer, as the device keeps it per Player (ADR 0020). */
export type Scoreboard = Awaited<ReturnType<ContractRouterClient<Contract>['progress']['scoreboard']>>;
/** The Player's open Difficulties, as the server last gave them. */
export type OpenDifficulties = Scoreboard['difficulties'];

/** The Difficulties, easiest first: the order they open in. */
export const easiestFirst: readonly Difficulty[] = ['beginner', 'intermediate', 'advanced'];

/**
 * Whether a Session of this Difficulty is locked for the Player, from the last answer this device
 * kept, or null when it has none: then only Byrjandi is open. The device never predicts an unlock
 * from runs still in its Outbox (ADR 0020).
 */
export function isLocked(difficulty: Difficulty, kept: Pick<OpenDifficulties, 'open'> | null): boolean {
  const open = kept?.open ?? 'beginner';
  return easiestFirst.indexOf(difficulty) > easiestFirst.indexOf(open);
}

/** What the Næst opnast cell shows: the next locked Difficulty's bar over its span, or that all are open. */
export type NextToOpen = { difficulty: Difficulty; done: number; of: number; daysLeft: number } | 'all-open';

/**
 * The next locked Difficulty, with the Trained Days done within its span and the Days left. A span
 * starts at the previous threshold, so the bar starts again from empty after Miðstig opens. The Days
 * left count to the threshold itself, so a Parent opening Miðstig early adds the Days it skipped.
 */
export function nextToOpen({ trainedDays, next }: OpenDifficulties): NextToOpen {
  if (next === null) return 'all-open';
  const of = next.threshold - next.spanFrom;
  const done = Math.min(of, Math.max(0, trainedDays - next.spanFrom));
  return { difficulty: next.difficulty, done, of, daysLeft: Math.max(0, next.threshold - trainedDays) };
}
