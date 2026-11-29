#!/usr/bin/env bash
# Mirror main onto gh-pages, which is what GitHub Pages serves.
#
# Why a branch: the GitHub App that pushed this repository has no Pages
# permission, so the Pages source could not be set to "main / (root)" through
# the API. Pushing a gh-pages branch is what turned Pages on, and Pages keeps
# serving gh-pages. Keep the two identical with this script.
#
# Usage: bash tools/publish.sh [--wait]
#   --wait   poll the live URL until it answers 200
set -euo pipefail

REMOTE="${REMOTE:-origin}"
BRANCH="gh-pages"
URL="https://gym092901-hue.github.io/ghosted/"

cd "$(dirname "$0")/.."

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "! working tree is dirty — commit first" >&2
  exit 1
fi

git fetch -q "$REMOTE"

if git rev-parse --verify -q "$REMOTE/main" >/dev/null; then
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse "$REMOTE/main")" ]; then
    git push "$REMOTE" main
  fi
else
  git push -u "$REMOTE" main
fi

if git rev-parse --verify -q "$REMOTE/$BRANCH" >/dev/null; then
  if [ "$(git rev-parse HEAD)" = "$(git rev-parse "$REMOTE/$BRANCH")" ]; then
    echo "= $BRANCH already matches main at $(git rev-parse --short HEAD)"
  else
    git push "$REMOTE" "main:$BRANCH"
  fi
else
  git push "$REMOTE" "main:$BRANCH"
fi

if [ "${1:-}" = "--wait" ]; then
  echo "waiting for $URL"
  for i in $(seq 1 40); do
    CODE=$(curl -s -o /dev/null -w '%{http_code}' "$URL" || true)
    if [ "$CODE" = "200" ]; then
      echo "live: $URL (HTTP 200 after $((i * 6))s)"
      exit 0
    fi
    printf '  %ss: HTTP %s\n' "$((i * 6))" "${CODE:-000}"
    sleep 6
  done
  echo "! still not 200 — check https://github.com/gym092901-hue/ghosted/actions" >&2
  exit 1
fi

echo "live: $URL"
