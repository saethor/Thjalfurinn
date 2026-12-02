import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { LibraryAdapters } from '../../application/library-adapters.ts';

/** Library's real adapters, on the connection main.ts opens. */
export function createLibraryAdapters(_infrastructure: { db: NodePgDatabase }): LibraryAdapters {
  return {};
}
