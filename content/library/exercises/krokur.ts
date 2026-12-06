import type { Exercise } from '@thjalfurinn/library/content';

export const krokur: Exercise = {
  id: 'krokur',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['REK', 'GAB'],
  text: {
    is: {
      name: 'Krókur',
      steps: ['Rektu boltann af stað', 'Fóturinn fram fyrir boltann', 'Kræktu honum til baka', 'Snúðu þér og eltu!'],
      why: 'Skyndileg stefnubreyting. Yamal fer á fullri ferð og breytir svo snöggt um átt – varnarmaðurinn rennur fram hjá.',
    },
  },
  animation: { key: 'exercises/krokur.bd102472.riv', stateMachine: 'Exercise' },
  retired: false,
};
