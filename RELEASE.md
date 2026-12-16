## PoE2 Companion Mac for Apple Silicon

Follow your Path of Exile 2 campaign, track XP and split times, build vendor and relic searches, and compare item listings in a resizable overlay. This free, non-commercial Mac port is based on [P4wnyhof’s original project](https://github.com/P4wnyhof/p4wny-poe2-companion). Thank you to [P4wnyhof](https://github.com/P4wnyhof) for sharing the source code.

### What changed since beta.1

- **Keep game cursor** is on by default. Scrolling, resizing, and clicking filters leave keyboard focus with PoE2. Click a field to edit it. You can switch back in **Settings → Overlay** or the diamond menu.
- **Control + Shift + O** hides the tracker and price check together. Press it again to bring back just the tracker.
- **Control + Shift + X** lets clicks reach the game through both panels, including their headers. Press it again to interact with the overlay.
- **Cheapest listings** now has a slim scrollbar and a separate column for listing times. Drag the wider gold grips or any corner to resize either panel.
- **Prices → Offline preview** opens a sample amulet with 16 simulated listings. It makes no trade requests and leaves the clipboard untouched.

### Install or update

1. Download **PoE2-Companion-v0.12.1-beta.3-macos-arm64.zip** and its **.sha256** file from Assets.
2. In the download folder, run `shasum -a 256 -c PoE2-Companion-v0.12.1-beta.3-macos-arm64.zip.sha256`. Check for `OK`.
3. Quit the previous version from the diamond menu, unzip the archive, and move **PoE2 Companion Mac.app** into Applications. Your preferences stay in your macOS account.

This Apple Silicon beta uses an ad hoc signature and has no Apple notarization. Gatekeeper may block the download. See the [installation and local build guide](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion#install-on-an-apple-silicon-mac).

### Testing and limitations

All 15 automated tests passed. The app launched on an Apple Silicon Mac running macOS 27.3. The tester who reported the cursor issue confirmed the improvement in beta.3. See the [test results](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/blob/main/docs/TESTING.md) for coverage and remaining checks.

Use English game text for item lookups. Live pricing uses internal trade website endpoints without confirmed authorization from Grinding Gear Games. Review the [data and limitations](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion#data-and-limitations) before using it. This independent project is unaffiliated with Grinding Gear Games.
