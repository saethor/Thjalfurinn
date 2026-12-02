// The whole API contract: each context's contract under its own key.
// Each context implements its part; apps/api combines them; apps/web calls it.
import { familyContract } from '@thjalfurinn/family/contract';
import { libraryContract } from '@thjalfurinn/library/contract';
import { progressContract } from '@thjalfurinn/progress/contract';
import { sharedContract } from '@thjalfurinn/shared/contract';
import { trainingContract } from '@thjalfurinn/training/contract';

export const contract = {
  shared: sharedContract,
  family: familyContract,
  library: libraryContract,
  training: trainingContract,
  progress: progressContract,
};

export type Contract = typeof contract;

// The limits on a Player's details, so the web app's form fields match the check.
export { NAME_LENGTH, NUMBER_RANGE } from '@thjalfurinn/family/contract';
// The Weekly Goals a Parent can set, so the web app's control matches the check.
export { WEEKLY_GOAL_RANGE } from '@thjalfurinn/progress/contract';
