import type { Exercise } from '@thjalfurinn/library/content';

export const draga: Exercise = {
  id: 'draga',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['BOL', 'REK'],
  text: {
    is: {
      name: 'Draga',
      steps: ['Ilin ofan á boltann', 'Draga til baka', 'Snúa og fara af stað', 'Svo hinn fóturinn'],
      why: 'Til að snúa frá varnarmanni. Yamal dregur boltann til baka og finnur nýtt pláss.',
    },
  },
  animation: { key: 'exercises/draga.2ecb9081.riv', stateMachine: 'Exercise' },
  retired: false,
};
