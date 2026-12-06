import type { Exercise } from '@thjalfurinn/library/content';

export const cruyff: Exercise = {
  id: 'cruyff',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'BOL'],
  text: {
    is: {
      name: 'Cruyff-snúningur',
      steps: ['Gabba skot', 'Ekki sparka!', 'Dragðu boltann bak við hinn fótinn', 'Snúðu þér og farðu'],
      why: 'Snúa undan pressu. Þegar varnarmaður kemur nálægt snýrðu þér frá honum – eins og Yamal þegar hann er umkringdur.',
    },
  },
  animation: { key: 'exercises/cruyff.b8492cb9.riv', stateMachine: 'Exercise' },
  retired: false,
};
