import { fileURLToPath } from 'node:url';

/** The auth schema's Drizzle migrations (Better Auth's tables), applied by `pnpm db:migrate` and Railway's pre-deploy. */
export const authMigrations = {
  name: 'auth',
  folder: fileURLToPath(new URL('./migrations', import.meta.url)),
};
