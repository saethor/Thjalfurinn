// Public to apps/api: the router factory, the adapter factory, the adapters type and published readers.
// Also the real clock and ids every context's adapters are built with, and the audience middlewares.
export { systemClock, uuidV7Ids } from './adapters/clock-and-ids.ts';
export { createSharedAdapters } from './adapters/database/index.ts';
// apps/api fills the per-request context Shared owns, and composes every context's router on it.
export {
  createSharedRouter,
  familyAudience,
  parentAudience,
  playerAudience,
  type SharedContext,
} from './adapters/rpc.ts';
export type { Clock, Ids } from './application/clock-and-ids.ts';
export type { SharedAdapters } from './application/shared-adapters.ts';
export { FIRST_INTENSITY, INTENSITY_SECONDS, type Intensity, intensities } from './domain/intensity.ts';
export { scrubErrorReport } from './domain/personal-data.ts';
export type { DeviceId, ParentId, PlayerId, SignedIn } from './domain/signed-in.ts';
export { type Skill, skills } from './domain/skill.ts';
