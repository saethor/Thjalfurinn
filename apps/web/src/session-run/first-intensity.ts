import type { Intensity } from '@thjalfurinn/shared/contract';

/**
 * The Intensity the Session cards show and the start screen starts on: Miðlungs, until they read
 * the Player's last one (`training.lastIntensity`, which is Miðlungs the first time).
 */
export const firstIntensity: Intensity = 'medium';
