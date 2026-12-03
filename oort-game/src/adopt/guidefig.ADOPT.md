# ADOPT note: guidefig (guide shows one figure), 3 Dec 2026

Adoption file: `src/adopt/guidefig.py`. Runs inside `build.py` through `exec`. Probes: `qa/guide-face-probe.js` (GF-01) and `qa/guide-one-figure-probe.js` (GF-02).

## What it changes

- `pkOn` marks the pack model `keep`, so the close-up visibility toggle in `hiPose` (chars.js) never touches it.
- While a pack model is on, `hiPose` keeps the blue close-up root hidden and the pack-hidden body parts hidden every frame, so near the guide only one figure shows.

## Why

Near her, `hiPose` toggled every child of her group except `keep` ones, and the pink pack model had no `keep`. Both figures could be visible, and the hidden body parts came back on each toggle.

## Not yet verified

- GF-02 checks the close-up branch only. The build run here has no `pack/` folder, so the pack branch is not exercised. Core should run GF-02 with the pack loaded and confirm the pink guide shows once and faces the player at the start house.
