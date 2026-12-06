# walkguard: villagers never walk through buildings (Forest, 3 Dec 2026)

Module: `src/adopt/walkguard.py` (one `rep` group, three anchors: top of `moveA`, bottom of `moveA`, before `function pwBlk`). Names added: `WKG`, `wkg*` functions, `window.__wguard`, agent fields `wkgW wkgB wkgG wkgN wkgS wkgP`. Do not rename them to `wg*` (waterguard already owns `wgDetour`).

## Problem
Walkers were never tested against the collision boxes (`blk`) that stop the player. The grid A* only sees 2 m cells, and several walks skip it: one-point direct paths (builders carrying to a piece, haulers), the "no route found" fallback that appends the raw target, diagonal steps that clip a solid corner, and the last leg to an exact target. Baseline measure: about 0.2% of walker samples (every 2 s, 4 to 5 days, 5 seeds) sit more than 25 cm inside a building box, mostly builders, porters, cutters and masons.

## What it does
1. `wkgGuard` (before a flat step, once per waypoint): if the straight leg crosses a live box, detour waypoints go in front of it, round one or two corners of the box grown by 0.7 m. A goal inside a box (door, yard post) gets an entry point on the side nearest the goal, so nobody crosses the building to reach its near wall. Walkers already inside the grown box are not blocked, so they can leave.
2. `wkgPush` (after a step): a step from outside a box to inside it is undone, sliding along the edge when one axis is free. After 12 pushes in a row the path is cut to its goal so nobody jams.
3. Boxes holding the walker's final goal are exempt from the push-back. Interior walkers (`rt`, `air`, `lyr`, underground) are untouched.

## Tests
- `node qa/walkguard/unit.js`: 9 cases on a stub box (cross, goal beside wall, goal inside, chained buildings, push-back).
- `OORT_HTML=built.html node qa/walkguard/check.js` (env `SEEDS=1,2,3 DAYS=4`): counts walkers that ENTER a building box. Exempt: a builder in its own lot's box, a walker heading into that box, and the 9.4 m scrying basin plaza collider (not a building; villagers gather there on purpose).
- Result: baseline 17 to 30 entries per run on seeds 3 and 5; with walkguard 0 over seeds 1 to 5 (about 80k samples). `node qa/check.js` passes. Plan-view trails before and after: `oort-plan/walkguard/trails-before.png` and `trails-after.png`.

## Known limits
- Cost: about +0.04 ms per sim step with 13 walkers (0.096 to 0.136 ms). The scan runs once per waypoint, the push-back uses the game's own box grid.
- Builders circling their own lot sometimes exhaust the 6 detours per goal (`WKG.stats.gaveUp`); the push-back still keeps them out. `WKG.fails` keeps the first 12 cases for debugging.
- The basin plaza box stays a big square; ask Forest if villagers should stay out of the water.
