// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
export { createFamilyAdapters } from './adapters/database/index.ts';
export { createFamilyRouter } from './adapters/rpc.ts';
export type { Devices, FamilyAdapters } from './application/family-adapters.ts';
export { playersOfParent } from './application/players.ts';
