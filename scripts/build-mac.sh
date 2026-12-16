#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" == Darwin && "$(uname -m)" == arm64 ]] || { echo "Use macOS on Apple Silicon"; exit 1; }
version=$(node -p "require('./package.json').version")
runtime=$(node -p "require('./package.json').devDependencies.electron")
checksum=d080c3b05a01bd16137f2c12ab9ebf083c577757fe846844ba325bafa8e8bdf4
archive="electron-v$runtime-darwin-arm64.zip"
out=dist
if [[ ${1:-} == --candidate ]]; then out="dist/candidate-$version"; fi
mkdir -p .cache "$out"
if [[ ! -f ".cache/$archive" ]]; then
  curl -fsSL --retry 3 "https://github.com/electron/electron/releases/download/v$runtime/$archive" -o ".cache/$archive.part"
  mv ".cache/$archive.part" ".cache/$archive"
fi
echo "$checksum  .cache/$archive" | shasum -a 256 -c -
tmp=$(mktemp -d "$PWD/.cache/build.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
ditto -x -k ".cache/$archive" "$tmp"
app="$tmp/PoE2 Companion Mac.app"
mv "$tmp/Electron.app" "$app"
res="$app/Contents/Resources"
rm "$res/default_app.asar"
mkdir "$res/app"
cp -R main.js macos.js overlay.js pricecheck.js preload.js package.json renderer data LICENSE THIRD_PARTY_NOTICES.txt "$res/app/"
cp "$tmp/LICENSE" "$res/Electron-LICENSE.txt"
cp "$tmp/LICENSES.chromium.html" "$res/"
find "$res/app" -name .DS_Store -delete
plist="$app/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string io.github.frostlight-selengrad.poe2companion "$plist"
plutil -replace CFBundleDisplayName -string 'PoE2 Companion Mac' "$plist"
plutil -replace CFBundleName -string 'PoE2 Companion Mac' "$plist"
plutil -replace CFBundleShortVersionString -string "${version%%-*}" "$plist"
plutil -replace CFBundleVersion -string "${version%%-*}" "$plist"
plutil -replace NSHumanReadableCopyright -string 'Original work © 2026 P4wnyhof. Non-commercial macOS adaptation by FrostLight-Selengrad.' "$plist"
plutil -remove CFBundleURLTypes "$plist" 2>/dev/null || true
plutil -remove CFBundleDocumentTypes "$plist" 2>/dev/null || true
if [[ -f scripts/icon.swift ]]; then
  mkdir "$tmp/Companion.iconset"
  swift -module-cache-path "$PWD/.cache/swift" scripts/icon.swift "$tmp/Companion.iconset"
  iconutil -c icns "$tmp/Companion.iconset" -o "$res/Companion.icns"
  plutil -replace CFBundleIconFile -string Companion.icns "$plist"
fi
codesign --force --deep --sign - --timestamp=none "$app"
codesign --verify --deep --strict --verbose "$app"
[[ "$(lipo -archs "$app/Contents/MacOS/Electron")" == arm64 ]]
zip="PoE2-Companion-v$version-macos-arm64.zip"
ditto -c -k --keepParent --norsrc "$app" "$tmp/$zip"
rm -rf "$out/PoE2 Companion Mac.app"
mv "$app" "$out/"
mv "$tmp/$zip" "$out/"
(cd "$out" && shasum -a 256 "$zip" > "$zip.sha256" && cat "$zip.sha256")
