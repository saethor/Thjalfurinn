import { orpc } from '../lib/orpc.ts';

/**
 * Which mode this Device is in, the Parent's or Player Mode, asked again on every navigation. The
 * guards only spare a screen that would be refused: the server is the check (ADR 0016).
 */
export const deviceQuery = orpc.family.device.queryOptions({ staleTime: 0 });
