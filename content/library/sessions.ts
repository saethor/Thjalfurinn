import type { BuiltInSession } from '@thjalfurinn/library/content';

// The built-in Sessions, two per Difficulty. Players see them sorted Byrjandi, Miðstig, Framhald and
// then in this order. A Session's Difficulty is its hardest Exercise's, and at least one must work
// out to Byrjandi. Removing one deletes it on the next deploy; Session Runs keep its id (ADR 0015).
export const sessions: BuiltInSession[] = [
  // Byrjandi
  {
    id: 'fyrsta-aefing',
    name: { is: 'Fyrsta æfing' },
    exerciseIds: ['tipp', 'rulla', 'yta', 'rullayta', 'io', 'veggur'],
  },
  {
    id: 'snertingar',
    name: { is: 'Snertingar' },
    exerciseIds: ['veggur', 'io', 'tipp', 'yta', 'rulla'],
  },
  // Miðstig
  {
    id: 'yamal-taekni',
    name: { is: 'Yamal-tækni' },
    exerciseIds: ['vmove', 'stopp', 'axlagabb', 'kroketta', 'snuningur'],
  },
  {
    id: 'rekja-og-snua',
    name: { is: 'Rekja og snúa' },
    exerciseIds: ['draga', 'svig', 'vinstri', 'krokur', 'lofti2', 'haelspyrna'],
  },
  // Framhald
  {
    id: 'framhald',
    name: { is: 'Framhald' },
    exerciseIds: ['skaeri', 'cruyff', 'teygja', 'tvoskaeri', 'utinn', 'kringum'],
  },
  {
    id: 'toframenn',
    name: { is: 'Töframenn' },
    exerciseIds: ['klippa', 'lyfta', 'skaeriut', 'laeri', 'trivela'],
  },
];
