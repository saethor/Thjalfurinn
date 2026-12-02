import { describe, expect, it } from 'vitest';
import { difficultyChoices } from './difficulty-choices.ts';

const thresholds = { intermediate: 3, advanced: 10 };

describe("the Difficulty screen's cards", () => {
  it("can't pick below what training opened, and shows the card opened by hand as the Parent's", () => {
    const choices = difficultyChoices({
      openedUpTo: 'advanced',
      earned: { open: 'intermediate', trainedDays: 4 },
      thresholds,
    });

    expect(
      choices.map(({ openedUpTo, chosen, pickable, training }) => ({ openedUpTo, chosen, pickable, training })),
    ).toEqual([
      { openedUpTo: 'none', chosen: false, pickable: false, training: null },
      { openedUpTo: 'intermediate', chosen: false, pickable: true, training: { done: 3, of: 3, by: 'training' } },
      { openedUpTo: 'advanced', chosen: true, pickable: true, training: { done: 4, of: 10, by: 'parent' } },
    ]);
  });

  it('chooses what training opened when the setting is lower, leaving the harder ones locked', () => {
    const choices = difficultyChoices({
      openedUpTo: 'none',
      earned: { open: 'intermediate', trainedDays: 3 },
      thresholds,
    });

    expect(choices.map(({ chosen, open, training }) => ({ chosen, open, by: training?.by ?? null }))).toEqual([
      { chosen: false, open: true, by: null },
      { chosen: true, open: true, by: 'training' },
      { chosen: false, open: false, by: 'locked' },
    ]);
  });
});
