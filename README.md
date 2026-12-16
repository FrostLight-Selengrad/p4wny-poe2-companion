# PoE2 Companion Mac

**Apple Silicon · Beta · English game text**

PoE2 Companion Mac puts your Path of Exile 2 campaign route, XP penalties, split timer, and item prices in a resizable overlay. See which permanent rewards are still ahead, build vendor and relic searches, and compare listings without leaving the game.

**[Download the Apple Silicon beta](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases/tag/v0.12.1-beta.3)** · [Release notes](RELEASE.md) · [Test results](docs/TESTING.md)

Beta.3 keeps the game cursor active while you scroll or click through filters. Try **Prices → Offline preview** to explore the new layout with a sample amulet. Press **Control + Shift + O** to hide both panels.

This is a free, non-commercial macOS adaptation maintained by [FrostLight-Selengrad](https://github.com/FrostLight-Selengrad). **Thank you to [P4wnyhof](https://github.com/P4wnyhof) for sharing the [original application and source code](https://github.com/P4wnyhof/p4wny-poe2-companion).** This fork started from [v0.12.1](https://github.com/P4wnyhof/p4wny-poe2-companion/commit/0f1a58dc139063d76e5f0ec773222db8846e770d). It is an independent community project, unaffiliated with Grinding Gear Games.

[Mac beta downloads](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases) · [Build and launch checks](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/macos.yml) · [Original Windows version](https://github.com/P4wnyhof/p4wny-poe2-companion/releases)

## Install on an Apple Silicon Mac

1. Download the matching `-macos-arm64.zip` and `.zip.sha256` files from the same **pre-release**. The GitHub source archives do not include the application.
2. In Terminal, go to the download folder and run `shasum -a 256 -c PoE2-Companion-v0.12.1-beta.3-macos-arm64.zip.sha256` using the file name for your version. Expect `OK`.
3. Extract the ZIP, move **PoE2 Companion Mac.app** into Applications and open it. The build is ad-hoc signed. It has no Apple Developer ID or notarization. Gatekeeper may block it. If that happens, use the local build steps below. Leave system security enabled.
4. Start PoE2. Try windowed fullscreen if another Space hides the overlay. In Settings, check for **Watching Client.txt**. Use **Browse** if automatic selection picked the wrong installation.

The game does not need to be moved or reinstalled. The app scans the shared Steam library, personal Steam libraries (including external paths from Steam) and the standalone client. It selects the most recently modified readable log on first launch. For example, a shared Steam installation may use the following path.

```text
/Users/Shared/SteamLibrary/steamapps/common/Path of Exile 2/Cache/Logs/Client.txt
```

## Controls

| Shortcut | Action |
| --- | --- |
| Control + Shift + O | Hide both overlays. Press again to show only the tracker |
| Control + Shift + X | Pass mouse clicks through both panels, including their headers. Press again to interact |
| Control + Shift + J / K | Previous / next campaign stop |
| Control + Shift + P | Start, pause or resume the timer |
| Control + Shift + E | Open the economy tracker |
| Control + Shift + D | Check an item you already copied in PoE2 |

**Settings → Overlay → Keep game cursor** is enabled by default on Mac. Ordinary mouse interaction leaves keyboard focus with the game. Click an input to edit a value and click a listing to finish. You can switch back to standard focus handling in Settings or from the diamond menu. With this mode active, use × or the hide shortcut to dismiss prices, since Escape may go to the game.

For a test without a trade lookup, choose **Preview price check (offline)** from the menu bar diamond, or **Prices → Offline preview**. This opens a sample amulet with simulated listings. It uses no clipboard data or trade requests. The regular Prices tab still loads poe.ninja data. Drag any edge or corner to resize the panels. The gold grips mark the middle of the edges. If click-through is on and the shortcut is unavailable, untick **Click-through** in the menu bar.

Copy the item description using the game's copy command **before** the price shortcut. The prices panel also has a **check copied item** button. This Mac version sends no simulated keystrokes. Change conflicts in Settings → Hotkeys. English item and level-up text is expected. Other game languages may give incomplete results.

## Data and limitations

The companion reads game logs locally, without reading game process memory. Item lookups read the clipboard on request. Searches send item filters to Path of Exile trade services. Prices, images, builds, creator links and update checks use external services. Preferences and caches are per macOS account in `~/Library/Application Support/PoE2 Companion Mac/`. Updates point to this fork. To upgrade, quit the app and replace the old application bundle.

The live item search inherited from upstream queries the trade website’s internal endpoints. This project has no confirmed authorization for those endpoints. See [GGG’s developer policy](https://www.pathofexile.com/developer/docs) before using live pricing. Use the offline preview to test overlay controls without making a trade request.

The packaged smoke test opens a hidden window against a synthetic log. It does not validate game focus, live market access, network limits or fullscreen behaviour. Please omit raw game logs, account names and clipboard data from public reports.

## Build from source

Use an Apple Silicon Mac with Node.js 24 and Xcode Command Line Tools. Run these commands from a checkout of this fork.

```sh
npm test
npm run build:mac
npm run smoke:mac
```

The build script verifies a pinned Electron runtime and packages the local sources directly. The ZIP and checksum appear in `dist/`. For a separate local candidate, use `npm run build:mac -- --candidate` and `npm run smoke:mac -- --candidate`. Output goes to `dist/candidate-<version>/`. Quit the previous build before opening a candidate because both use a single app profile. For development with an unpacked app use `npm ci` and `npm start`. See [the maintainer guide](AGENTS.md) for the release checklist and [the upstream guide](docs/UPSTREAM.md) for original features and Windows instructions.

## Credits and licensing

The original [MIT license](LICENSE) is preserved. The non-commercial purpose describes this project and does not narrow the MIT grant. [Third-party notices](THIRD_PARTY_NOTICES.txt) credit ExileXP, the PoE2 Wiki and GuyThatDies. Wiki illustrations have separate CC BY-NC 3.0 terms. Path of Exile 2 belongs to Grinding Gear Games.

[What has been tested on macOS](docs/TESTING.md) · [Fast unit checks](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/actions/workflows/test.yml)
