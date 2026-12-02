// Public to apps/web: the Shared context's part of the oRPC contract, and what both ends share.
// Each procedure is built on one of shared's audience bases (ADR 0016).
export const sharedContract = {};

// The three Intensities, and the work and rest times each sets.
export { FIRST_INTENSITY, INTENSITY_SECONDS, type Intensity, intensities } from './domain/intensity.ts';
// The error-report backstop, the same in the API and the web app.
export { scrubErrorReport } from './domain/personal-data.ts';
// The six Skills, in their fixed order.
export { type Skill, skills } from './domain/skill.ts';
