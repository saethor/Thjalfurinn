#!/bin/sh
# Shows `scripts/check-vocabulary.sh` catches a leak, run in CI. It writes a throwaway fixture
# repo in a temp directory, which `pnpm test` must never do, so it is a script rather than a
# Vitest test.
set -u

check="$(cd "$(dirname "$0")" && pwd)/check-vocabulary.sh"
fixture=$(mktemp -d)
trap 'rm -rf "$fixture"' EXIT
cd "$fixture" && git init -q . || exit 1
mkdir -p apps/api/src/auth apps/web/src/sign-in apps/web/src/routes packages/family/src packages/training/src

fail() { echo "$1"; exit 1; }

echo 'export const user = 1;' > apps/api/src/auth/better-auth.ts
sh "$check" > /dev/null || fail 'Failed on "user" inside the auth adapter, where it is allowed.'

echo 'export const user = 1;' > apps/web/src/sign-in/sign-in.ts
sh "$check" > /dev/null || fail 'Failed on "user" inside the web sign-in module, where it is allowed.'

echo "import { useRouter } from '@tanstack/react-router';" > apps/web/src/routes/__root.tsx
sh "$check" > /dev/null || fail 'Failed on TanStack Router'"'"'s useRouter, which is not "user".'

echo 'export const user = 1;' > packages/family/src/leak.ts
sh "$check" > /dev/null && fail 'Passed with "user" leaked into packages/family.'
rm packages/family/src/leak.ts

echo 'const user = Route.useRouteContext();' > apps/web/src/routes/index.tsx
sh "$check" > /dev/null && fail 'Passed with "user" on the same line as useRouteContext.'
rm apps/web/src/routes/index.tsx

echo 'export type KidProfile = {};' > packages/family/src/leak.ts
sh "$check" > /dev/null && fail 'Passed with "kid" leaked into packages/family.'
rm packages/family/src/leak.ts

echo 'export const playlist = [];' > packages/training/src/leak.ts
sh "$check" > /dev/null && fail 'Passed with "playlist" leaked into packages/training.'
rm packages/training/src/leak.ts

echo 'POSTGRES_USER: thjalfurinn # the user' > docker-compose.yml
sh "$check" > /dev/null && fail 'Passed with "user" on the same line as POSTGRES_USER.'

echo 'check-vocabulary.sh allows the auth adapter and the web sign-in module, and catches leaks.'
