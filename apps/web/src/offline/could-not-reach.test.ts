import { describe, expect, it } from 'vitest';
import { CouldNotReach, reaching } from './could-not-reach.ts';

// What fetch does with no wifi, and what a bug in the code around it looks like.
const noWifi: typeof fetch = () => Promise.reject(new TypeError('Failed to fetch'));
const answers =
  (status: number): typeof fetch =>
  () =>
    Promise.resolve(new Response(null, { status }));

describe('a request that could not reach Þjálfurinn', () => {
  it('is told apart when nothing answers', async () => {
    await expect(reaching(noWifi)('/rpc/family/device')).rejects.toBeInstanceOf(CouldNotReach);
  });

  it('is not a server that answered, even with an error', async () => {
    const response = await reaching(answers(500))('/rpc/family/device');

    expect(response.status).toBe(500);
  });
});
