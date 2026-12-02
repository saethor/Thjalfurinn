import type { AnimationFilesSource } from '@thjalfurinn/library';

// Read only by the entry points (main.ts, migrate.ts, sync-content.ts, seed.ts) and the test
// suites' setup, at startup (CODING_STANDARDS.md).

/** The environment variable `name`, or stop before any work starts, naming it. */
export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (see .env.example).`);
  return value;
}

/** The environment variable `name`, or `undefined` when it isn't set: for a variable whose absence means something. */
export function optional(name: string): string | undefined {
  return process.env[name] || undefined;
}

/**
 * Where the content sync asks whether an animation is stored: the animations bucket with its read
 * token, or, with R2_ACCESS_KEY_ID `off` (local development, the end-to-end flows), nowhere. `off`
 * is refused when deployed, where a missing animation must stop the deploy.
 */
export function animationFiles(): AnimationFilesSource {
  const accessKeyId = required('R2_ACCESS_KEY_ID');
  if (accessKeyId !== 'off') {
    return {
      accountId: required('R2_ACCOUNT_ID'),
      accessKeyId,
      secretAccessKey: required('R2_SECRET_ACCESS_KEY'),
      bucket: required('R2_ANIMATIONS_BUCKET'),
    };
  }
  const deployed = optional('RAILWAY_ENVIRONMENT_NAME');
  if (deployed !== undefined) {
    throw new Error(
      `R2_ACCESS_KEY_ID is "off" in the deployed environment "${deployed}", which skips checking that animations are stored. Set the R2 read token (see .env.example).`,
    );
  }
  return 'unchecked';
}
