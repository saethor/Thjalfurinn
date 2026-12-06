import type { Exercise } from '@thjalfurinn/library/content';

export const veggur: Exercise = {
  id: 'veggur',
  kind: 'drill',
  difficulty: 'beginner',
  skills: ['SPY', 'BOL'],
  text: {
    is: {
      name: 'Veggurinn',
      steps: ['Sparka í vegginn', 'Stoppa með ilinni', 'Skipta um fót'],
      why: 'Góð fyrsta snerting. Yamal tekur boltann vel niður og er strax tilbúinn í næstu hreyfingu.',
    },
  },
  animation: { key: 'exercises/veggur.45a54b92.riv', stateMachine: 'Exercise' },
  retired: false,
};
