import type { Exercise } from '@thjalfurinn/library/content';

export const yta: Exercise = {
  id: 'yta',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['BOL'],
  text: {
    is: {
      name: 'Ýta og draga',
      steps: ['Ilin ofan á boltann', 'Ýttu fram', 'Dragðu til baka', 'Skipta um fót'],
      why: 'Ilin er stýrið. Yamal stjórnar boltanum með ilinni þegar hann bíður eftir réttu augnabliki.',
    },
  },
  animation: { key: 'exercises/yta.1788de03.riv', stateMachine: 'Exercise' },
  retired: false,
};
