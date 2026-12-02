import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Email } from '../adapters.ts';

/**
 * The `email` adapter for local development and the end-to-end flows (`RESEND_API_KEY=off`):
 * nothing is sent. The newest magic link to an address is written to `<directory>/<address>.txt`,
 * where an end-to-end flow reads it, and printed to the process log for a developer to open.
 */
export function createOutboxEmail(directory: string): Email {
  return {
    async sendMagicLink({ to, link }) {
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, `${encodeURIComponent(to.toLowerCase())}.txt`), link);
      console.log(`Magic link (not sent, RESEND_API_KEY=off): ${link}`);
    },
  };
}
