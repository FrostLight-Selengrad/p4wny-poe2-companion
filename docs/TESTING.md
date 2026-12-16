# Mac beta verification

## 0.12.1-beta.3 · Apple Silicon beta · 16 December 2026

In beta.2, the pointer switched to the macOS arrow during movement, then to the game cursor at rest over an interactive overlay. The new **Keep game cursor** setting leaves the two panels non-key during mouse use and temporarily enables keyboard focus for editing. This is separate from click-through. The setting is available in **Settings → Overlay** and the diamond menu.

| Check | Result | Evidence |
| --- | --- | --- |
| Syntax and 15 Node tests | Passed | Includes click-through, delayed blur after editing, interactive resizing and restoring normal focus |
| Local ZIP and signature | Passed | Local build SHA-256 `96f6a53a67658f9e2d8fb77fa09f396948fa9e95d8b7a57291f6ee9f620b4232`. Strict deep signature verification passed |
| Terminal launch | Blocked | macOS aborted in `_RegisterApplication` in the restricted terminal. Rechecked via graphical launch |
| Isolated graphical QA | Passed | Sample panel stayed non-key when resized from 440 to 405 px and on scrolling. Focus was granted for numeric edits (5 → 6 and 32 → 31), then released on click. Item-level checkbox toggled on the first click and the panel stayed open. No live item requests |
| Candidate on desktop | Passed | Verified version, shortcuts O and X, current log, settings toggle off/on and saved `keepGameCursor: true` |
| Game cursor | Positive user feedback | The player who reported cursor switching confirmed that beta.3 works well. No automated game inputs were used. Additional display configurations and a clean install on a second Mac remain unverified |

The local build hash identifies the test archive. Use the checksum attached to the [published release](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases/tag/v0.12.1-beta.3) to verify a download. ZIP compression can differ.

### Compare cursor modes

Try **Prices → Offline preview**. Move and pause on one listing, then hover and pause over a checkbox. Repeat after clicking the checkbox, after leaving a numeric field and on the resize grip. Confirm the stash still responds. Compare with **Keep game cursor** disabled if needed. Record whether the cursor switches before clicking, after clicking or only while typing. The field takes keyboard focus intentionally. Use × or Control + Shift + O to hide the preview.

Build separately with `npm run build:mac -- --candidate`. Run `npm run smoke:mac -- --candidate`. Local candidates now go in `dist/candidate-<version>/`. Quit the previous build before opening a new one. Do not publish from an unverified candidate.

## 0.12.1-beta.2 · Local candidate · 16 December 2026

Apple Silicon, macOS 27.3. Built separately in `dist/candidate/`. The prior release stays in `dist/`. The two builds share a profile and a single-instance lock. Use Quit on the older build before opening the candidate. A hidden panel can still own the lock.

| Check | Result | Evidence |
| --- | --- | --- |
| Syntax and Node tests | Passed | 12 tests including all eight directions, min size, secondary display, repeated retargeted drags, hiding a popup on its own and sample mode with no market or clipboard IPC |
| Candidate ZIP | Passed | SHA-256 `70bfca10d173824dd14cb9227c811266019e4efd5b798e5dee9e8f9fe2657f53`. Extracted bundle passed strict deep ad hoc signature verification |
| Terminal smoke launch | Blocked | macOS aborted in `_RegisterApplication` before Electron reached the entry point. The separate graphical QA run passed synthetic log startup |
| Graphical startup | Passed | Closed beta.1 via Quit, opened candidate, confirmed Settings version, active shortcuts O and X, current Steam log and visible tracker |
| Preview | Passed | The packaged preview opened while the tracker kept focus. The Window menu showed a separate Price check window with 16 sample listings and a visible offline label |
| Panel interactions | Passed in isolated desktop QA | Opened inactive, cancelled a pending popup, restored click-through focusability, hid both panels through the toggle handler, collapsed to 56 × 56 and restored to 480 × 760 |
| Layout | Passed in isolated desktop QA | Right, left, bottom, top drags in sequence resized 440 × 640 to 374 × 640, 340 × 640, 340 × 550 and 340 × 469. Verified scrolling and filter access. Measured 10 px after the age column at 440 and 340 px width |
| In-game stash, cursor and focus | Pending | User to check in PoE2. No automated game inputs, process inspection or live item search in this regression run |

### Manual check for the reported stash issue

1. In fullscreen, open **Prices → Offline preview**. An alternate route is the menu bar diamond → **Preview price check (offline)**.
2. Hover the header, listing dates, the side grip and a filter. Check that the cursor stays stable and the grip alone shows the resize cursor. Drag across a listing and release. A second drag on another edge must work.
3. Scroll the list, click a filter, then click a visible stash outside both panels. Verify that the first click reaches the game. Repeat after changing a numeric filter.
4. Press **Control + Shift + X** and try the stash through a panel, including the header. Press the shortcut again to restore interaction.
5. Press **Control + Shift + O** with both panels visible and again with only the price check open. Each time the overlay should disappear completely. The next press should restore just the tracker.
6. If this fails, record the game build, fullscreen mode, screen count and whether X or O restored input. Compare with windowed fullscreen. Avoid sending any game actions through automated tests.

## 0.12.1-beta.1 · 16 December 2026

The locally packaged app was checked on Apple Silicon with macOS 27.3. The app code corresponds to `ea9de91`. The later runner selection change leaves the app files unchanged.

| Check | Result | Evidence |
| --- | --- | --- |
| JavaScript syntax and five Node tests | Passed | Shared and external Steam paths, missing logs, copied item parser, beta ordering and Mac update filtering |
| ZIP integrity and signing | Passed locally | ZIP checksum matched. The extracted app passed strict deep signature verification. The executable is arm64 and the signature is ad hoc. |
| Desktop launch and exit | Passed locally | Campaign opened, displayed an area from a real log and closed with Quit. |
| Multiple installations | Passed locally | With both shared Steam and standalone logs present, Settings displayed the current shared Steam log. |
| Hotkey registration | Passed locally | All seven default shortcuts showed active in Settings. |
| Prices and regex tools | Passed locally | Prices listed currencies. Regex displayed the Vendor and Relics controls and act presets. |
| In-game overlay and focus | User reported regression | After using the overlay the stash stopped responding. Hiding with Control + Shift + O restored control. The cursor flickered over the fullscreen game. |
| Copied item lookup | Partially verified by user | A screenshot showed a magic level 38 amulet, priced listings and filters. Native scrollbars covered listing ages. Market accuracy and the trade link remain unchecked. |
| Fresh download on a second Mac | Pending | Verify the public ZIP digest, app signature and Gatekeeper behaviour. |

### Reproduce a startup failure

In a restricted terminal session the local smoke process stopped with SIGABRT in macOS `_RegisterApplication` before the JavaScript entry point. The same application bundle opened from the desktop. Record which launch method failed. Keep the desktop result and the GitHub-hosted smoke result separate.

Run `npm test` for fast checks and `npm run build:mac && npm run smoke:mac` on a Mac with a graphical session. Use the existing [release checklist](../AGENTS.md). For a clean first launch, use a separate test account or the smoke test's isolated profile. Avoid deleting personal settings.

### Report a regression

Include the exact app version, macOS version, CPU architecture, Steam or standalone installation, game language, display mode, reproduction steps and expected versus actual behaviour. Redact personal paths, account names and trade messages. A short excerpt around the error is preferable to sharing a full game log.
