import { AwsClient } from 'aws4fetch';
import type { AnimationFiles } from '../../application/library-adapters.ts';

/** The animations bucket in R2 (EU jurisdiction), and a token that may read it. */
export type AnimationsBucket = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

/**
 * Where the content sync asks whether an animation is stored: the bucket, with its read token, or
 * `unchecked`, where every key counts as stored. `unchecked` is for local development and the
 * end-to-end flows, which have no token; the entry points refuse it when deployed.
 */
export type AnimationFilesSource = AnimationsBucket | 'unchecked';

/**
 * The animations bucket asked over R2's S3 API with a signed `HEAD` (the bucket's own endpoint, not
 * its public domain, which a CDN could answer from).
 */
export function createAnimationFiles(source: AnimationFilesSource): AnimationFiles {
  if (source === 'unchecked') return { exists: async () => true };
  const r2 = new AwsClient({
    accessKeyId: source.accessKeyId,
    secretAccessKey: source.secretAccessKey,
    service: 's3',
    region: 'auto',
  });
  const bucketUrl = `https://${source.accountId}.eu.r2.cloudflarestorage.com/${source.bucket}/`;
  return {
    async exists(key) {
      const response = await r2.fetch(new URL(key, bucketUrl), { method: 'HEAD' });
      if (response.ok) return true;
      if (response.status === 404) return false;
      throw new Error(`The animations bucket answered ${response.status} for ${key}.`);
    },
  };
}
