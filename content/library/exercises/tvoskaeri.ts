import type { Exercise } from '@thjalfurinn/library/content';

export const tvoskaeri: Exercise = {
  id: 'tvoskaeri',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'SNE'],
  text: {
    is: {
      name: 'Tvöföld skæri',
      steps: ['Hægri yfir boltann', 'Vinstri yfir boltann', 'Vinstri ýtir boltanum →', 'Hratt og mjúkt'],
      why: 'Tvöfalt gabb ruglar varnarmanninn enn meira – svona gabb hjálpa Yamal að komast fram hjá einn á móti einum.',
    },
  },
  animation: { key: 'exercises/tvoskaeri.591ca769.riv', stateMachine: 'Exercise' },
  retired: false,
};
