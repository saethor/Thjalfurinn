import type { Exercise } from '@thjalfurinn/library/content';

export const lofti2: Exercise = {
  id: 'lofti2',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['BOL', 'SNE'],
  text: {
    is: {
      name: 'Báðir fætur á lofti',
      steps: ['Vinstri upp', 'Hægri upp', 'Til skiptis', 'Teldu í röð!'],
      why: 'Báðir fætur sterkir. Yamal notar mest vinstri, en því betri sem hægri er, því erfiðara er að lesa þig.',
    },
  },
  animation: { key: 'exercises/lofti2.165cc4e1.riv', stateMachine: 'Exercise' },
  retired: false,
};
