# PoE2 Companion Mac v0.12.1-beta.3 packaging

This branch reproduces the Apple Silicon application built and tested on macOS 27.3. The [release source](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/tree/8b34bc999e2ee85ed08fb1a59710317e6d097de1) is the target of the release tag. Continue development on main.

The workflow checks the pinned Electron runtime and reconstructs the signed app from the source files and the macOS packaging metadata. The metadata includes the Mac icon, bundle settings and ad hoc signature differences. It contains no private signing key. The Linux runner checks the size and SHA-256 of every entry and verifies the entire unpacked app against the desktop-tested copy.

The manifest covers all 688 entries, including modes and symlink targets. Its SHA-256 is `74cac1028ae1308f5e8204e4063e44a7619bf1aa8b8ca6e1edbc7ae4119482a2`. ZIP compression may differ. Use the checksum in [release assets](https://github.com/FrostLight-Selengrad/p4wny-poe2-companion/releases/tag/v0.12.1-beta.3) to verify the published download.

The signature data belongs only to beta.3. Future builds require their own metadata.
