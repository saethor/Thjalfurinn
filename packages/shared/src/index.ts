// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
export { createSharedAdapters } from './adapters/database/index.ts';
// apps/api fills the per-request context Shared owns, and composes every context's router on it.
export { createSharedRouter, type SharedContext } from './adapters/rpc.ts';
export type { SharedAdapters } from './application/shared-adapters.ts';
export { scrubErrorReport } from './domain/personal-data.ts';
export type { ParentId, PlayerId, SignedIn } from './domain/signed-in.ts';
export { type Skill, skills } from './domain/skill.ts';
