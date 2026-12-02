import { configDefaults, defineConfig } from 'vitest/config';

// `pnpm test` never touches Postgres (docs/TESTING_STANDARDS.md): adapter tests run only in `pnpm test:adapters`.
export default defineConfig({
  test: { exclude: [...configDefaults.exclude, '**/*.adapters.test.ts'] },
});
