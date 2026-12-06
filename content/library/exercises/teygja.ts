import type { Exercise } from '@thjalfurinn/library/content';

export const teygja: Exercise = {
  id: 'teygja',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'SNE'],
  text: {
    is: {
      name: 'Teygja',
      steps: ['Hægri utanfótar →', 'Strax innanfótar ←', 'Fóturinn sleppir ekki boltanum', 'Hratt!'],
      why: 'Hraðar fætur og gabb. Boltinn fer í aðra áttina og strax í hina – þetta þjálfar sömu snöggu fætur og Yamal notar á kantinum.',
    },
  },
  animation: { key: 'exercises/teygja.63e7ee3d.riv', stateMachine: 'Exercise' },
  retired: false,
};
