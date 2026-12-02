import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';
import type { Difficulty } from '../i18n/difficulty-names.ts';

/** A Player's settings, as `progress.familyProgress` gives them. */
type Settings = Awaited<ReturnType<ContractRouterClient<Contract>['progress']['familyProgress']>>[number]['settings'];
/** The Parent's "opened up to" setting (ADR 0019). */
export type OpenedUpTo = Settings['openedUpTo'];

/** One card on the Difficulty screen: Bara Byrjandi, Upp í Miðstig or Upp í Framhald. */
export type DifficultyChoice = {
  difficulty: Difficulty;
  /** The setting picking this card stores. */
  openedUpTo: OpenedUpTo;
  /** The card up to which the Player's Difficulties are open now: the higher of training and the setting. */
  chosen: boolean;
  /** Open now, by training or by the Parent. */
  open: boolean;
  /** Below what training opened, a card can't be picked: what training opened stays open (ADR 0019). */
  pickable: boolean;
  /**
   * For a harder card, the Trained Days towards it (counted from the first Day), and who opened it:
   * training, the Parent's setting, or neither yet. Null for Bara Byrjandi.
   */
  training: { done: number; of: number; by: 'training' | 'parent' | 'locked' } | null;
};

const easiestFirst: readonly Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const settingOf = (difficulty: Difficulty): OpenedUpTo => (difficulty === 'beginner' ? 'none' : difficulty);
const rankOf = (setting: OpenedUpTo) => (setting === 'none' ? 0 : easiestFirst.indexOf(setting));

/** The Difficulty screen's three cards, easiest first, from the Player's settings. */
export function difficultyChoices({
  openedUpTo,
  earned,
  thresholds,
}: Pick<Settings, 'openedUpTo' | 'thresholds'> & {
  earned: Pick<Settings['earned'], 'open' | 'trainedDays'>;
}): DifficultyChoice[] {
  const floor = easiestFirst.indexOf(earned.open);
  const top = Math.max(floor, rankOf(openedUpTo));
  return easiestFirst.map((difficulty, rank) => ({
    difficulty,
    openedUpTo: settingOf(difficulty),
    chosen: rank === top,
    open: rank <= top,
    pickable: rank >= floor,
    training: difficulty === 'beginner' ? null : towards(thresholds[difficulty], rank),
  }));

  function towards(of: number, rank: number): NonNullable<DifficultyChoice['training']> {
    const by = rank <= floor ? 'training' : rank <= rankOf(openedUpTo) ? 'parent' : 'locked';
    return { done: Math.min(earned.trainedDays, of), of, by };
  }
}
