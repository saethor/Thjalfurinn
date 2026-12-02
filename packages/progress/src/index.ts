// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
// Also the catch-up, which apps/api runs after `training` records a run (ADR 0016).
export { createProgressAdapters } from './adapters/database/index.ts';
export { createProgressRouter } from './adapters/rpc.ts';
export { awardPendingRuns } from './application/award-pending-runs.ts';
export type { OwnProgressAdapters, ProgressAdapters } from './application/progress-adapters.ts';
