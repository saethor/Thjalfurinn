import { createFakeAwards, createFakeOpenedUpTo } from './index.ts';
import { describeProgressAdapters } from './progress-adapters-behaviour.ts';

describeProgressAdapters('Progress fakes', () => ({ awards: createFakeAwards(), openedUpTo: createFakeOpenedUpTo() }));
