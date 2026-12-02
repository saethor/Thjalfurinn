import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import type { Skill } from '@thjalfurinn/shared/contract';

/** Each Skill's name, for `i18n._(skillNames[skill])`. Exercise content is data; Skill names are UI text. */
export const skillNames: Record<Skill, MessageDescriptor> = {
  BOL: msg`Ball control`,
  REK: msg`Dribbling`,
  GAB: msg`Feints`,
  SNE: msg`Agility`,
  SPY: msg`Kicking`,
  VIN: msg`Left foot`,
};
