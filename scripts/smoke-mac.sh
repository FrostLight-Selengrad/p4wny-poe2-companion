#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
zip="PoE2-Companion-v$version-macos-arm64.zip"
out=dist
if [[ ${1:-} == --candidate ]]; then out="dist/candidate-$version"; fi
(cd "$out" && shasum -a 256 -c "$zip.sha256")
tmp=$(mktemp -d "${TMPDIR:-/tmp}/poe2-mac-smoke.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
ditto -x -k "$out/$zip" "$tmp"
app="$tmp/PoE2 Companion Mac.app"
codesign --verify --deep --strict "$app"
mkdir -p "$tmp/profile"
TMPDIR="$tmp/profile/" "$app/Contents/MacOS/Electron" --companion-smoke-test 2>&1 | tee "$tmp/result"
grep -Fq "COMPANION_SMOKE_OK arm64 $version" "$tmp/result"
