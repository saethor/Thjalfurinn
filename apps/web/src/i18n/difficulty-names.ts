import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import type { ContractRouterClient } from '@orpc/contract';
import type { Contract } from '@thjalfurinn/contract';

/** Byrjandi, Miðstig or Framhald: a Session's Difficulty, as `library.sessions` gives it. */
export type Difficulty = Awaited<
  ReturnType<ContractRouterClient<Contract>['library']['sessions']>
>[number]['difficulty'];

/** Each Difficulty's name, for `i18n._(difficultyNames[difficulty])`: Byrjandi, Miðstig, Framhald. */
export const difficultyNames: Record<Difficulty, MessageDescriptor> = {
  beginner: msg`Beginner`,
  intermediate: msg`Intermediate`,
  advanced: msg`Advanced`,
};
