import { createFakeSessionRuns } from './index.ts';
import { describeTrainingAdapters } from './training-adapters-behaviour.ts';

describeTrainingAdapters('Training fakes', () => ({ sessionRuns: createFakeSessionRuns() }));
