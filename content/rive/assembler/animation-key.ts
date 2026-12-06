// The R2 key of an Exercise Animation, `exercises/<exercise-id>.<hash>.riv`, versioned by a hash of its
// assembled source (ADR 0022). This is the authoring side's one definition of the key; the library's
// content schema (packages/library/src/domain/content-schema.ts) checks the same shape on its side.

import { createHash } from 'node:crypto';

const versionLength = 8;

/** The short lowercase hex hash of assembled RML, the version in its animation's key. */
export function versionOf(rml: string): string {
  return createHash('sha256').update(rml).digest('hex').slice(0, versionLength);
}

export function animationKey(exerciseId: string, version: string): string {
  return `exercises/${exerciseId}.${version}.riv`;
}

/** Matches any version of the Exercise's animation key, for pointing its content entry at a new one. */
export function anyAnimationKeyOf(exerciseId: string): RegExp {
  return new RegExp(`exercises/${exerciseId}\\.[0-9a-f]{${versionLength}}\\.riv`);
}
