#!/usr/bin/env bash
# graphnote E2E test runner
# Nix の devshell (Node.js) + Nix の Chromium で Playwright を実行
set -euo pipefail

cd "$(dirname "$0")/.."

# Nix の Chromium パスを動的に解決
CHROMIUM_STORE=$(nix eval --raw "nixpkgs#chromium.outPath" 2>/dev/null || true)
if [ -n "$CHROMIUM_STORE" ] && [ -x "$CHROMIUM_STORE/bin/chromium" ]; then
  export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="$CHROMIUM_STORE/bin/chromium"
else
  # フォールバック: nix shell で解決
  export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=$(nix shell nixpkgs#chromium -c which chromium)
fi

echo "Chromium: $PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"

exec nix develop -c npx playwright "$@"
