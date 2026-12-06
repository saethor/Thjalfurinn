import type { Exercise } from '@thjalfurinn/library/content';

export const rulla: Exercise = {
  id: 'rulla',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['BOL'],
  text: {
    is: {
      name: 'Rúlla',
      steps: ['Ilin ofan á boltann', 'Rúlla til hliðar ↔', 'Skipta um fót'],
      why: 'Ilin stjórnar boltanum. Yamal færir boltann til hliðar til að komast fram hjá varnarmanni.',
    },
  },
  animation: { key: 'exercises/rulla.79e5fcba.riv', stateMachine: 'Exercise' },
  retired: false,
};
