import type { BuiltInSession } from '@thjalfurinn/library/content';

// The built-in Sessions, in the order Players see them. Removing one deletes it on the next deploy;
// Session Runs keep its id (ADR 0015).
export const sessions: BuiltInSession[] = [
  {
    id: 'fyrsta-aefing',
    name: { is: 'Fyrsta æfing' },
    exerciseIds: ['tipp', 'rulla', 'kroketta', 'draga', 'vinstri', 'stopp', 'krokur'],
  },
  {
    id: 'yamal-taekni',
    name: { is: 'Yamal-tækni' },
    exerciseIds: ['vmove', 'stopp', 'axlagabb', 'kroketta', 'snuningur', 'klippa'],
  },
  {
    id: 'framhald',
    name: { is: 'Framhald' },
    exerciseIds: ['skaeri', 'cruyff', 'teygja', 'tvoskaeri', 'utinn', 'kringum'],
  },
];
