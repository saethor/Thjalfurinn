import type { Exercise } from '@thjalfurinn/library/content';

export const vmove: Exercise = {
  id: 'vmove',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['REK', 'BOL'],
  text: {
    is: {
      name: 'V-hreyfing',
      steps: [
        'Hægri il á boltann',
        'Draga til baka',
        'Hægri innanfótar ýtir boltanum aftur fyrir vinstri fót ←',
        'Saman verður þetta V',
      ],
      why: 'Fljót stefnubreyting. Yamal breytir um átt á augabragði og skilur varnarmanninn eftir.',
    },
  },
  animation: { key: 'exercises/vmove.a157585e.riv', stateMachine: 'Exercise' },
  retired: false,
};
