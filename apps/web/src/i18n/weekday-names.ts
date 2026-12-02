import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

type WeekdayName = { letter: MessageDescriptor; name: MessageDescriptor };

/**
 * A Day's weekday: the letter on its disc in the Vikan cell ("M Þ M F F L S" in Icelandic, Monday
 * first) and its name for a screen reader. Fixed strings, not `Intl`: browsers ship no Icelandic
 * weekday names, so `Intl` would print English letters on the Icelandic screen.
 */
export function weekdayName(day: string): WeekdayName {
  switch (new Date(`${day}T00:00:00Z`).getUTCDay()) {
    case 1:
      return { letter: msg({ message: 'M', context: 'Monday' }), name: msg`Monday` };
    case 2:
      return { letter: msg({ message: 'T', context: 'Tuesday' }), name: msg`Tuesday` };
    case 3:
      return { letter: msg({ message: 'W', context: 'Wednesday' }), name: msg`Wednesday` };
    case 4:
      return { letter: msg({ message: 'T', context: 'Thursday' }), name: msg`Thursday` };
    case 5:
      return { letter: msg({ message: 'F', context: 'Friday' }), name: msg`Friday` };
    case 6:
      return { letter: msg({ message: 'S', context: 'Saturday' }), name: msg`Saturday` };
    default:
      return { letter: msg({ message: 'S', context: 'Sunday' }), name: msg`Sunday` };
  }
}
