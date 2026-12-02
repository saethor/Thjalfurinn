import type { Animations } from '../../application/library-adapters.ts';

/**
 * The public animations bucket in R2, on its own domain (R2_PUBLIC_BASE_URL). Building a URL needs
 * no request, so the in-memory fakes use this one too.
 */
export function createAnimations({ publicBaseUrl }: { publicBaseUrl: string }): Animations {
  const base = publicBaseUrl.endsWith('/') ? publicBaseUrl : `${publicBaseUrl}/`;
  return {
    urlOf: (key) => new URL(key, base).href,
  };
}
