import { useQuery } from '@tanstack/react-query';
import type { Intensity } from '@thjalfurinn/shared/contract';
import { orpc } from '../lib/orpc.ts';

/** Miðlungs: what the Session cards and the start screen show until the server says otherwise. */
export const firstIntensity: Intensity = 'medium';

/**
 * The Intensity the Session cards show and the start screen starts on: the Player's last one
 * (`training.lastIntensity`), and Miðlungs while it loads or with no network.
 */
export function useLastIntensity(): Intensity {
  const last = useQuery(orpc.training.lastIntensity.queryOptions());
  return last.data ?? firstIntensity;
}
