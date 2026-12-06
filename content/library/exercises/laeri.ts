import type { Exercise } from '@thjalfurinn/library/content';

export const laeri: Exercise = {
  id: 'laeri',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['BOL'],
  text: {
    is: {
      name: 'Læri og fótur',
      steps: ['Fótur upp', 'Læri upp', 'Fótur – læri – fótur', 'Teldu í röð!'],
      why: 'Stjórn með öllum líkamanum. Yamal tekur á móti boltanum með fæti, læri eða brjósti – og missir hann ekki.',
    },
  },
  animation: { key: 'exercises/laeri.69b81621.riv', stateMachine: 'Exercise' },
  retired: false,
};
