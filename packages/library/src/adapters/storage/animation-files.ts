import type { AnimationFiles } from '../../application/library-adapters.ts';

/**
 * The public animations bucket in R2, asked over its public domain (R2_PUBLIC_BASE_URL) with a
 * `HEAD`. The files are public (ADR 0013), so the content sync needs no R2 token, and local
 * development and the end-to-end setup ask the same bucket a deploy does. Cloudflare doesn't cache
 * `.riv` responses on the custom domain, so a fresh upload answers at once.
 */
export function createAnimationFiles({ publicBaseUrl }: { publicBaseUrl: string }): AnimationFiles {
  const base = publicBaseUrl.endsWith('/') ? publicBaseUrl : `${publicBaseUrl}/`;
  return {
    async exists(key) {
      const response = await fetch(new URL(key, base), { method: 'HEAD' });
      if (response.ok) return true;
      if (response.status === 404) return false;
      throw new Error(`The animations bucket answered ${response.status} for ${key}.`);
    },
  };
}
