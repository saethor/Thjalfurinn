import { memoryAdapter } from 'better-auth/adapters/memory';

/** Better Auth's tables in memory, empty: createTestApp's database for the auth adapter. */
export function inMemoryAuthDatabase() {
  return memoryAdapter({ user: [], session: [], account: [], verification: [], rateLimit: [], passkey: [] });
}
