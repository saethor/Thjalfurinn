import type { Exercise } from '@thjalfurinn/library/content';

export const skaeri: Exercise = {
  id: 'skaeri',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'REK'],
  text: {
    is: {
      name: 'Skæri',
      steps: [
        'Hægri fótur í hring yfir boltann',
        'Stíga niður með hægri',
        'Vinstri ýtir boltanum hina leiðina ←',
        'Svo öfugt',
      ],
      why: 'Gabb! Varnarmaðurinn fer í ranga átt og þú kemst fram hjá – eins og Yamal á kantinum.',
    },
  },
  animation: { key: 'exercises/skaeri.27f3e59e.riv', stateMachine: 'Exercise' },
  retired: false,
};
