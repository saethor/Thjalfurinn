import type { Exercise } from '@thjalfurinn/library/content';

export const haelspyrna: Exercise = {
  id: 'haelspyrna',
  kind: 'drill',
  difficulty: 'intermediate',
  skills: ['SPY'],
  text: {
    is: {
      name: 'Hælspyrna',
      steps: ['Stígðu yfir boltann', 'Hællinn í boltann', 'Boltinn fer aftur fyrir þig', 'Sendu á félaga!'],
      why: 'Óvænt sending. Yamal sendir oft þangað sem varnarmenn búast ekki við – hælspyrna er ein leiðin.',
    },
  },
  animation: { key: 'exercises/haelspyrna.2af9b7b9.riv', stateMachine: 'Exercise' },
  retired: false,
};
