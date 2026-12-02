import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import type { Tier } from '../session-run/run-result.ts';

/** Each Tier's name, for `i18n._(tierNames[tier])`: Brons, Silfur, Gull, Platína, Demantur, Goðsögn. */
export const tierNames: Record<Tier, MessageDescriptor> = {
  bronze: msg`Bronze`,
  silver: msg`Silver`,
  gold: msg`Gold`,
  platinum: msg`Platinum`,
  diamond: msg`Diamond`,
  legend: msg`Legend`,
};
