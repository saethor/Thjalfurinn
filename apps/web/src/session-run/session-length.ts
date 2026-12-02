import { INTENSITY_SECONDS, type Intensity } from '@thjalfurinn/shared/contract';

/**
 * How long a Session of `exerciseCount` Exercises takes at `intensity`, in whole seconds: work for
 * each Exercise and a rest between two, none after the last. The lead-in isn't counted. Display
 * only: the Session Run times itself.
 */
export function sessionLength(exerciseCount: number, intensity: Intensity): number {
  const { work, rest } = INTENSITY_SECONDS[intensity];
  return exerciseCount * work + Math.max(0, exerciseCount - 1) * rest;
}
