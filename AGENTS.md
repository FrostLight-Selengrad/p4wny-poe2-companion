# Maintaining PoE2 Companion Mac

Work in [FrostLight-Selengrad/p4wny-poe2-companion](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion) on `main`. The [original project by P4wnyhof](https://github.com/P4wnyhof/p4wny-poe2-companion) was imported at `0f1a58dc139063d76e5f0ec773222db8846e770d`. Publish only to the fork. Preserve the author credit, original project link, MIT license, and THIRD_PARTY_NOTICES.txt. The Mac adaptation is free and non-commercial. Write public documentation and release notes in English.

## Start a session

1. Check `git status -sb`, `git remote -v`, and `git rev-parse HEAD`. Check that origin is the fork and preserve any uncommitted work.
2. Compare package.json with the latest tag, the release commit, and the branch tip. Review [Actions](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/macos.yml), [Releases](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases), and the open checks in [the test matrix](docs/TESTING.md).
3. Run `npm test`. For an interactive development session use Node.js 24, `npm ci`, and `npm start`. Packaging also works without node_modules.

## Code map

- `macos.js` discovers log files, filters explicitly copied items, and selects eligible Mac updates from the fork.
- `main.js` manages windows, shortcuts, settings, log tailing, IPC, and the launch check. `preload.js` exposes the renderer API.
- `overlay.js` manages panel focus, click-through, and resizing. `renderer/overlay.js` and `renderer/overlay.css` share the resize controls between the tracker and price panel. Verify both windows after a change.
- `pricecheck.js` and `renderer/itemparse.js` handle price checks and item parsing. Keep copying manual. Never log clipboard contents. Use `renderer/price-sample.js` for offline checks.
- `renderer/` contains the UI. `data/` contains the route, filters, and reference data. Keep personal settings, logs, cookies, secrets, and private paths out of Git.

## Build and test on Mac

1. Use an Apple Silicon Mac with a graphical session. Run `npm test && npm run build:mac && npm run smoke:mac`. To keep an earlier build, add `-- --candidate` to each of the two Mac commands. Output goes to `dist/candidate-<version>/`. Quit the previous app from the diamond menu before launching the new one. Hiding it leaves the single-instance lock in place.
2. When changing Electron, update both dependency declarations and the official runtime digest in `scripts/build-mac.sh`. Keep the script’s source list in sync with all required modules. The smoke check extracts the ZIP and expects `COMPANION_SMOKE_OK` from a temporary profile with a synthetic log.
3. If a restricted terminal aborts with SIGABRT in `_RegisterApplication`, try a normal desktop session or a macOS runner. Record each result separately. Check preload and renderer errors, ZIP digest, architecture, signature, and actual launch.
4. Verify the active Client.txt in Settings. A shared Steam installation typically uses `/Users/Shared/SteamLibrary/steamapps/common/Path of Exile 2/Cache/Logs/Client.txt`. With multiple installations, compare modification dates. Each macOS account has separate settings.
5. Check zone updates, XP, timer pause, click-through, shortcut registration, and actual shortcut handling in game. Compare fullscreen and windowed fullscreen when focus is affected. Follow the [cursor and stash checks](docs/TESTING.md).
6. Start with **Prices → Offline preview**. For a live check, review the [trade endpoint limitations](README.md#data-and-limitations) first. A player copies an English item description manually and presses Control + Shift + D. Check league, modifiers, price, trade link, empty clipboard, offline errors, restart, and saved preferences.
7. Record macOS version, CPU architecture, game and app versions, steps, expected behaviour, and observed results. Keep automated results separate from desktop tests and player feedback. Update docs/TESTING.md for each release.

## Sync upstream

If missing, add the upstream remote with `git remote add upstream https://github.com/P4wnyhof/p4wny-poe2-companion.git`. Run `git fetch upstream main` and `git log --oneline HEAD..upstream/main`. Port changes on a separate branch. Preserve Mac log discovery, manual copy, overlay focus behaviour, the fork’s update URLs, tests, and credit. Keep Windows-specific behaviour out of the Mac client.

## Publish a beta

1. For a verification-only build use **macOS Apple Silicon → Run workflow** with publish disabled. The fork owner may need to enable Actions. Never ask for a password or access token in chat.
2. For a new release, use `npm version <next-version> --no-git-tag-version` with an unused version. Check package-lock.json and update README.md, CHANGELOG.md, RELEASE.md, and docs/TESTING.md. Run tests and `git diff --check`.
3. For an authorized release, push to main in the fork. Changes to package.json or the Mac workflow trigger the build and prerelease jobs. To publish manually, select main and enable publish. Never replace an existing release or its files.
4. With the GitHub connector, verify the current branch SHA, build the tree from its base, commit with the right parent, and update the branch without force. If workflow permissions are unavailable, provide the checked YAML for the owner to install through GitHub. Never commit a personal access token.
5. Check the [Node workflow](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/test.yml) and the Mac verify and prerelease jobs. Confirm the tag points to the intended source commit. Verify the uploaded ZIP and its matching checksum by downloading both and running `shasum -a 256 -c <archive>.zip.sha256`. Compare the GitHub asset digest. Check the extracted app with `codesign --verify --deep --strict --verbose "PoE2 Companion Mac.app"`. Report any remaining runner limitations. Leave system security enabled. The beta is ad hoc signed without Apple notarization.

## Reproducing a tested bundle when a Mac runner is unavailable

If the Mac queue stalls, check the exact app on the desktop and monitor Actions. A queued job alone does not establish failure. Use the normal Mac workflow whenever possible.

[Beta.1](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases/tag/v0.12.1-beta.1) corresponds to `708791e`. Its published ZIP SHA-256 is `6f29571972c70a9abc82e75d25638ad2865a0fa04aa22adb48c6ac6ddcdf0226`. A [separate packaging run](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/runs/49855354357) reproduced the desktop-tested application on Linux. The [release branch](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/tree/release/mac-0.12.1-beta.1/packaging) contains the reproduction script and metadata specific to that build.

For a new version, capture fresh metadata from its signed Mac bundle. Pin the source commit, Electron runtime digest, metadata digest, and archive identity. Never transfer signature bytes from another build. Compare every uncompressed file, mode, and symlink target with the tested app. Compression may change the ZIP digest. Publish the digest for the actual uploaded ZIP and verify the extracted app on macOS. All 684 entries matched for beta.1.
