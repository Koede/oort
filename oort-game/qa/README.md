# oort-game/qa

Test scripts for the Kingdom of Oort game. Read TEST-PLAN.md first.

- `lib.js`: shared boot (serves three.js locally, exposes the renderer as `window.__R`), recorder, save.
- `smoke.js`, `perf.js`, `econ.js`: the three suites. Run with `node`, from this folder.
- `probe.js`: scratch diagnostics.
- `results/`: JSON output per run. `perf-baseline.json` is the regression reference.
- `builds/`: copy of the built game used for the first run (reproducibility).

Setup: Node 18+ and Playwright (`require('playwright')` works from any directory in cloud sessions). Do not run `playwright install`.

## Headless run without the asset pack

`sh qa/headless.sh` builds the game and runs `qa/check.js` (lint, compile, smoke, frame loop, every save in `qa/saves`) with no licensed pack: `qa/stub/mkstub.js` writes plain-box stand-ins for the character models and NPC atlas, and the build runs in a private mount where `/mnt/project-files` is this clone. People look like blocks, so use the private build for anything visual. Set `OORT_SCRATCH` to change the work folder (default `/tmp/oort-headless`).

## Checks with no browser (qa/nodecheck.js)

`node qa/nodecheck.js path/to/kingdom-of-oort.html [--days 3] [--seed N]` boots the built game in plain Node on a small stand-in page (`qa/nodesim.js`) with a renderer that draws nothing. It checks errors, positions, coin and saves, and is quick enough for runs of many game days. It cannot judge looks, frame rate or anything only a real browser does, so `check.js` is still the check before publishing.

## Visual review shots (qa/shots.js)

Run the shot tool on a build before you report a visual change done, then look at the picture for the spot your change touches.

- Run: `OORT_HTML=/path/to/built/kingdom-of-oort.html node qa/shots.js` (from oort-game). Name spots to run only those: `node qa/shots.js plaza ledger`.
- Output in `qa/shots/`: one PNG per spot, `contact-sheet.png` (all spots in one picture), `manifest.json` (status per spot: ok, missing, or error, plus the build's date and the notes).
- A spot marked `missing` means its feature is not in that build yet (for example the Goals tab). A spot marked `error` means something threw, read the note.
- Add a spot by adding one line to `qa/shots.config.js` (fields are documented at the top of that file). Use fixed coordinates, because lot names change between runs.
- Speed: about 10 s to boot with software WebGL, about 1 minute for the full run. Shots are 1280x720; set `SHOT_SCALE=2` for detail.

## Building collisions (qa/bldcol/)

`node qa/bldcol/footprint.js` (every building blocks player and walkers), `node qa/bldcol/reroute.js` (worn lane through a building is routed round), `node qa/bldcol-orbit.js` (orbit and walk-in frames). See `src/adopt/zbldcol.ADOPT.md`.

## Playing the main story with no browser (qa/mainstory-play.js)

`node qa/mainstory-play.js path/to/kingdom-of-oort.html [-v] [--part=1]` plays it as a player would. Parts 1 to 4 are chapter 1: the invitation, the wrong hour, first light with both answers, a skipped tour, a save in the middle and every old save. Parts 5 and 6 play every built story in order in a town grown to size, 5 with the first answer everywhere and 6 with the last, saving and reloading inside each, part 7 plays the three endings, and part 8 a chapter 2 that was begun before the Tower had its crown room, and part 9 the stair below the third landing, walked down and up. `-v` prints what is said. The parts can run side by side.
