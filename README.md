# PoE2 Companion Mac

**Apple Silicon · Beta · English game text**

Follow your Path of Exile 2 campaign without leaving the game. The overlay tracks the current area, shows permanent rewards and XP penalties, and keeps a split timer. You can also build vendor and relic searches, view poe.ninja prices and look up a copied item.

This is a free, non-commercial macOS adaptation maintained by [FrostLight-Selengrad](https://github.com/FrostLight-Selengrad). **Thank you to [P4wnyhof](https://github.com/P4wnyhof) for sharing the [original application and source code](https://github.com/P4wnyhof/p4wny-poe2-companion).** This fork started from [v0.12.1](https://github.com/P4wnyhof/p4wny-poe2-companion/commit/0f1a58dc139063d76e5f0ec773222db8846e770d). It is an independent community project, unaffiliated with Grinding Gear Games.

[Mac beta downloads](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases) · [Build and launch checks](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/macos.yml) · [Original Windows version](https://github.com/P4wnyhof/p4wny-poe2-companion/releases)

## Install on an Apple Silicon Mac

1. Download the matching `-macos-arm64.zip` and `.zip.sha256` files from the same **pre-release**. The GitHub source archives do not include the application.
2. In Terminal, go to the download folder and run `shasum -a 256 -c PoE2-Companion-v0.12.1-beta.1-macos-arm64.zip.sha256` using the file name for your version. Expect `OK`.
3. Extract the ZIP, move **PoE2 Companion Mac.app** into Applications and open it. The build is ad-hoc signed. It has no Apple Developer ID or notarization. Gatekeeper may block it. If that happens, use the local build steps below. Leave system security enabled.
4. Start PoE2. Try windowed fullscreen if another Space hides the overlay. In Settings, check for **Watching Client.txt**. Use **Browse** if automatic selection picked the wrong installation.

The game does not need to be moved or reinstalled. The app scans the shared Steam library, personal Steam libraries (including external paths from Steam) and the standalone client. It selects the most recently modified readable log on first launch. A common path is:

```text
/Users/Shared/SteamLibrary/steamapps/common/Path of Exile 2/Cache/Logs/Client.txt
```

## Controls

| Shortcut | Action |
| --- | --- |
| Control + Shift + O | Show or hide the overlay |
| Control + Shift + X | Toggle mouse click-through |
| Control + Shift + J / K | Previous / next campaign stop |
| Control + Shift + P | Start, pause or resume the timer |
| Control + Shift + E | Open the economy tracker |
| Control + Shift + D | Check an item you already copied in PoE2 |

Copy the item description using the game's copy command **before** the price shortcut. The prices panel also has a **check copied item** button. This Mac version sends no simulated keystrokes. Change conflicts in Settings → Hotkeys. English item and level-up text is expected. Other game languages may give incomplete results.

## Data and limitations

The companion reads game logs locally, without reading game process memory. Item lookups read the clipboard on request. Searches send item filters to Path of Exile trade services. Prices, images, builds, creator links and update checks use external services. Preferences and caches are per macOS account in `~/Library/Application Support/PoE2 Companion Mac/`. Updates point to this fork. To upgrade, quit the app and replace the old application bundle.

The packaged smoke test opens a hidden window against a synthetic log. It does not validate game focus, live market access, network limits or fullscreen behaviour. Please omit raw game logs, account names and clipboard data from public reports.

## Build from source

Use an Apple Silicon Mac with Node.js 24 and Xcode Command Line Tools. From a checkout of this fork run:

```sh
npm test
npm run build:mac
npm run smoke:mac
```

The build script verifies a pinned Electron runtime and packages the local sources directly. The ZIP and checksum appear in `dist/`. For development with an unpacked app use `npm ci` and `npm start`. See [the maintainer guide](AGENTS.md) for the release checklist and [the upstream guide](docs/UPSTREAM.md) for original features and Windows instructions.

## Credits and licensing

The original [MIT license](LICENSE) is preserved. The non-commercial purpose describes this project and does not narrow the MIT grant. [Third-party notices](THIRD_PARTY_NOTICES.txt) credit ExileXP, the PoE2 Wiki and GuyThatDies. Wiki illustrations have separate CC BY-NC 3.0 terms. Path of Exile 2 belongs to Grinding Gear Games.

[What has been tested on macOS](docs/TESTING.md) · [Fast unit checks](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/test.yml)
