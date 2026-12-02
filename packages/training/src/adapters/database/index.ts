import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TrainingAdapters } from '../../application/training-adapters.ts';

/** Training's real adapters, on the connection main.ts opens. */
export function createTrainingAdapters(_infrastructure: { db: NodePgDatabase }): TrainingAdapters {
  return {};
}
