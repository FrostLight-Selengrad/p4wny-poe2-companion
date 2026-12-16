# Mac beta verification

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
| In-game overlay and focus | Pending | Test a live area transition, click-through and fullscreen switching. |
| Copied item lookup | Pending | Check an English item against live trade results, including the league, modifiers and trade link. |
| Fresh download on a second Mac | Pending | Verify the public ZIP digest, app signature and Gatekeeper behaviour. |

### Reproduce a startup failure

In a restricted terminal session the local smoke process stopped with SIGABRT in macOS `_RegisterApplication` before the JavaScript entry point. The same application bundle opened from the desktop. Record which launch method failed. Keep the desktop result and the GitHub-hosted smoke result separate.

Run `npm test` for fast checks and `npm run build:mac && npm run smoke:mac` on a Mac with a graphical session. Use the existing [release checklist](../AGENTS.md). For a clean first launch, use a separate test account or the smoke test's isolated profile. Avoid deleting personal settings.

### Report a regression

Include the exact app version, macOS version, CPU architecture, Steam or standalone installation, game language, display mode, reproduction steps and expected versus actual behaviour. Redact personal paths, account names and trade messages. A short excerpt around the error is preferable to sharing a full game log.
