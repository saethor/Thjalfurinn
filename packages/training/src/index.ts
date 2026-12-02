// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
export { createTrainingAdapters } from './adapters/database/index.ts';
export { createTrainingRouter } from './adapters/rpc.ts';
export type { TrainingAdapters } from './application/training-adapters.ts';
