#!/bin/sh
# `pnpm lint:vocabulary`: code speaks the glossary (GLOSSARY.md, CODING_STANDARDS.md).
#
# Banned words, each the _Avoid_ of a glossary term that is easy to slip into code:
#   user     -> Parent, Player, Admin or login account. Only the auth adapter (apps/api/src/auth/)
#               and the web sign-in module (apps/web/src/sign-in/sign-in.ts) wrap Better Auth's "user".
#   kid      -> Player
#   workout  -> Exercise or Session
#   playlist -> Session
#   avatar   -> Player Card
# Docs (*.md) may name the words they avoid. Vendored agent skills and the throwaway design
# prototype (prototypes/) are not our domain code. dependency-cruiser sees imports, not identifiers,
# hence a grep.

# Third-party names, not ours: TanStack Router's useRouter/useRouteContext, React's
# useReducer/useRef and Rive's useRive (only "use" + "R..."), the browser's navigator.userAgent,
# the WebAuthn options of Chromium's virtual authenticator, Postgres's POSTGRES_USER and Sentry's
# `dataCollection.userInfo`.
# Only the names themselves are let through, not the rest of their line.
allowed='POSTGRES_USER|useRoute|useReducer|useRef|useRive|userAgent|hasUserVerification|isUserVerified|userVerification|userInfo'
banned='user|kid|workout|playlist|avatar'

found=$(git grep --untracked -I -n -i -E "$banned" -- \
  apps packages scripts ops .github docker-compose.yml '*.json' '*.ts' '*.tsx' '*.cjs' \
  ':!apps/api/src/auth/**' ':!apps/web/src/sign-in/sign-in.ts' ':!*.md' ':!pnpm-lock.yaml' \
  ':!scripts/check-vocabulary*.sh' ':!skills-lock.json' \
  ':!.agents/**' ':!.claude/**' ':!.codex/**' ':!.github/skills/**' ':!.github/agents/**' ':!.github/hooks/**' \
  ':!.impeccable/**' ':!prototypes/**' |
  awk -v allowed="$allowed" -v banned="$banned" '{
    # Look past "path:line:" at the matched text, with the allowed names taken out.
    text = $0; sub(/^[^:]*:[0-9]+:/, "", text); gsub(allowed, "", text)
    if (tolower(text) ~ banned) print
  }')

if [ -n "$found" ]; then
  echo 'Use the glossary'"'"'s terms: Parent/Player/Admin/login account (not "user"), Player (not "kid"),'
  echo 'Exercise or Session (not "workout"), Session (not "playlist"), Player Card (not "avatar"):'
  echo "$found"
  exit 1
fi
