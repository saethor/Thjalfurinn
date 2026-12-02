import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import type { Intensity } from '@thjalfurinn/shared/contract';

/** Each Intensity's name, for `i18n._(intensityNames[intensity])`: Létt, Miðlungs, Erfitt. */
export const intensityNames: Record<Intensity, MessageDescriptor> = {
  light: msg`Light`,
  medium: msg`Medium`,
  hard: msg`Hard`,
};
