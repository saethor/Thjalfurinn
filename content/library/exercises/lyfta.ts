import type { Exercise } from '@thjalfurinn/library/content';

export const lyfta: Exercise = {
  id: 'lyfta',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['BOL'],
  text: {
    is: {
      name: 'Lyfta upp',
      steps: ['Ilin á boltann', 'Rúllaðu boltanum upp á tærnar', 'Lyftu boltanum upp', 'Taktu hann niður mjúkt'],
      why: 'Mjúk boltameðferð. Yamal stjórnar boltanum sama hvernig hann kemur – á jörðinni eða í loftinu.',
    },
  },
  animation: { key: 'exercises/lyfta.e91601dc.riv', stateMachine: 'Exercise' },
  retired: false,
};
