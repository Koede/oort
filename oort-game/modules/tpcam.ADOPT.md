# Adopting tpcam.js and shopui.js (for the core thread, "Build Quiet House and core features")

Written 27 Nov 2026 by "Add third-person camera and shop restyle". Neither file edits build.py, src/ or base.html.
Files: `modules/tpcam.js` (third-person camera and player body), `modules/tpcam.test.js` (67 checks), `modules/shopui.js` (parchment shop and haggle screens), `modules/shopui.test.js` (17 checks). Both pass under node.

## Where to inline (IMPORTANT: not the seed marker)
Both wiring blocks read `player`, `PL`, `cam`, `exO` and `#say`. In the current build `PL` (base.html line ~622) and `exO` come AFTER the last `// ---------- seed the city ----------` marker, so inlining there throws "Cannot access 'PL' before initialization" and the game never boots. Verified in a scratch build.

Insert both files, in this order, immediately BEFORE the line `window.__oort={` (the last one in the closure, around line 17590 of the built file):

1. `tpcam.js` (pure core plus wiring; the wiring runs only when `player`, `PL`, `cam` and `scene` exist)
2. `shopui.js` (its wiring waits for `#say` and `exO`)

Neither file needs anything else in the closure. Both leave the sim and RNG streams alone.

## What tpcam does
- `V` toggles first and third person. A `View: first|third` button is appended to `#ctl`. The mouse wheel zooms in third person. The choice is saved in localStorage `oort.view` (a device setting, not game state).
- The player body is one fixed apprentice from primitives (ivory tunic, indigo cloak, brass belt, under 45 meshes, under 6,000 triangles). `TPC.setBody(group)` swaps in another group with the same part names later.
- Camera: orbit boom from the head with a shoulder offset. It shortens to the first clear point (terrain via `ground()`, building footprints via `blocked()` below wall height) and eases back out. It never sits inside solid (checked with 4000 random poses in tests).
- Inside rooms (`__EN.state !== 'out'`), third person is forced to first person and returns on exit. `TPC.C.interior='keep'` turns that off (there is no ceiling data, so this is not recommended).
- Walk cycle, facing toward the walking direction, and a soft blob shadow. No shadow maps.
- Teleports (travel keys) reset the boom so the camera never streaks across the map.
- No `Math.random` and no `rnd()`. Nothing in the module touches a save section.

## What shopui does
- Only `#say` while `exO.g.id` starts with `SHP`. Every other dialogue keeps its old look.
- Menu as tiles, goods as a price list with dotted leaders, one good as Buy buttons, haggle as three bid tiles with a "up to N% off" line, and a patience meter (pips from `S.h2.fails`). A won bargain shows a wax seal, a lock shows a grey seal.
- The option indexes, `.dopt` class, `data-i`, Enter and Space all keep working, so `dlgKey` and the 1 to 9 keys are unchanged. Economy and the seeded haggle roll are not touched.
- High contrast (`html.stg-hc`) and coarse pointers (44 px rows) are handled.

## Checks run
- `node modules/tpcam.test.js` and `node modules/shopui.test.js`: all pass.
- Scratch build (pub build plus both files, headless Chromium, swiftshader):
  - `V` gives third person, camera settles at 3.6 m, body visible, no page errors from the new code.
  - Walking forward with W keeps the camera clear, body faces its walk direction.
  - Talking to the shopkeeper (Selvari, The Daily Loaf) shows the parchment menu; key 3 shows haggle with three bids and the patience pips.
- Known: the headless frame rate is low, so the boom eases out slowly there. Real hardware is faster.

## Before shipping (for the core thread)
- Performance: the probe runs about 150 terrain and footprint tests per frame in third person. Measure with the F3 overlay (`perf` readout) against first person in a town with many buildings. If it costs more than about 0.5 ms, cache the probe per 0.1 m cell.
- Forest's look: the apprentice body is a first pass (primitives). Character work on the Selvari and townsfolk models is a separate thread, so `TPC.setBody` is the hook for it.
- Add `V view` to the keys line in the HUD (the module does this when it finds `#keys`).
