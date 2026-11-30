#!/usr/bin/env bash
#
# Fresh-install smoke test: guards against the "Cannot find module 'typescript'"
# startup crash that broke every flatfile CLI command under npx / isolated
# installs (flatfile@3.12.1, @4.0.0).
#
# Packs the CLI, installs the tarball into an empty temp prefix using an
# isolated npm cache (no workspace node_modules, no shared cache — the same
# conditions as `npx flatfile@latest`), then runs `flatfile --version` from
# that prefix. Exits nonzero if the command fails or emits a module-resolution
# error.

set -euo pipefail

CLI_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$CLI_DIR/dist"

if [ ! -f "$DIST/index.js" ]; then
  echo "smoke-install: $DIST/index.js not found — build the CLI first (turbo run build --filter=flatfile...)" >&2
  exit 1
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

PACK_DIR="$WORK/pack"
mkdir -p "$PACK_DIR"
(cd "$CLI_DIR" && npm pack --pack-destination "$PACK_DIR" --silent)

TARBALL="$(ls "$PACK_DIR"/flatfile-*.tgz)"
PREFIX="$WORK/prefix"
CACHE="$WORK/cache"

if ! npm install --prefix "$PREFIX" --cache "$CACHE" --no-audit --no-fund "$TARBALL" >"$WORK/install.log" 2>&1; then
  echo "smoke-install: FAIL — tarball install failed:" >&2
  tail -40 "$WORK/install.log" >&2
  exit 1
fi

set +e
OUTPUT="$("$PREFIX/node_modules/.bin/flatfile" --version 2>&1)"
STATUS=$?
set -e

echo "smoke-install: --version exited $STATUS with output:"
echo "$OUTPUT"

if [ $STATUS -ne 0 ]; then
  echo "smoke-install: FAIL — flatfile --version exited nonzero in an isolated install" >&2
  exit 1
fi
if echo "$OUTPUT" | grep -qE "Cannot find module|MODULE_NOT_FOUND"; then
  echo "smoke-install: FAIL — module-resolution error on startup" >&2
  exit 1
fi
if ! echo "$OUTPUT" | grep -qE '[0-9]+\.[0-9]+\.[0-9]+'; then
  echo "smoke-install: FAIL — expected a semver version in --version output" >&2
  exit 1
fi

echo "smoke-install: PASS"
