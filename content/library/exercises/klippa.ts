import type { Exercise } from '@thjalfurinn/library/content';

export const klippa: Exercise = {
  id: 'klippa',
  kind: 'drill',
  difficulty: 'advanced',
  skills: ['GAB', 'VIN', 'SPY'],
  text: {
    is: {
      name: 'Klippa inn',
      steps: ['Byrjaðu hægra megin', 'Gabba til hægri', 'Vinstri klippir boltann inn ←', 'Skjóta með vinstri'],
      why: 'Uppáhaldshreyfing Yamal: frá hægri kanti inn á vinstri fótinn – og skot!',
    },
  },
  animation: null,
  retired: false,
};
