import { createFakeAwards, createFakeOpenedUpTo, createFakeWeeklyGoals } from './index.ts';
import { describeProgressAdapters } from './progress-adapters-behaviour.ts';

describeProgressAdapters('Progress fakes', () => ({
  awards: createFakeAwards(),
  weeklyGoals: createFakeWeeklyGoals(),
  openedUpTo: createFakeOpenedUpTo(),
}));
