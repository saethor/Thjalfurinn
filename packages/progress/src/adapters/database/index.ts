import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { ProgressAdapters } from '../../application/progress-adapters.ts';

/** Progress's real adapters, on the connection main.ts opens. */
export function createProgressAdapters(_infrastructure: { db: NodePgDatabase }): ProgressAdapters {
  return {};
}
