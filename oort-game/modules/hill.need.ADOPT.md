# ADOPT: terraces need a reason (modules/hill.js, 27 Nov 2026)

Forest: "too many terraces built for no reason other than cliff gradient."

## Root cause
- With routes removed (27 Nov), terrace candidates are sited on any slope with grade 0.16 to 0.5 (`hlSlopeSeeds`), and the old `hlInit` built **every** candidate at startup: stone wall, soil slab, instanced crops and the bit-2 cell block. Only the planting (crop count) followed houses finishing. So the walls were on the cliff whether or not anything needed level ground.

## The rule (in hill.js; no build.py or src/ change)
- `HLNEED={on:1,house:26,wearMin:2}`. A candidate is built only if a house lot (any `lots` entry with `b`, planned or placed) lies within 26 m of its middle (plus half the lot size), or a footpath cell (`tread >= 2`) lies under one of its row points.
- `hlNeeded(t)` checks that. `hlPromote()` walks `HL.cand` in rank order and promotes each needed one: `t.id` becomes its promotion order, and it joins `HL.terr`. Promoted terraces are never removed.
- `hlGrow()` promotes first (rebuilding walls only when something was promoted), then the existing growth from state (`U` from finished lots) runs as before.
- `hlInit` keeps every candidate in `HL.cand` and starts `HL.terr=[]`.
- `hlTick`'s "lot placed on a terrace" check now looks at `HL.cand`: an unbuilt candidate under a lot is skipped (`t.skip`), a built one dies as before.
- Candidate siting, the seeds and the RNG sequence are unchanged (the test checks this), so the same seed still gives the same possible terraces.

## Save compatibility
- Terraces are not stored in saves. `HL.dead` holds ids, and ids are now promotion order. Saves from before this change load with an empty `HL.terr` and terraces are promoted again from state. A save can hold a dead id with no terrace behind it, which is harmless.
- No day numbers. Need comes from lots and tread.

## Tested (node oort-game/modules/hill.need.test.js, all pass)
Old file (hill.pre-need.js.bak) and new file run on the game heightfield (src/hgt.json) with the same planner.

| seed | old built at startup | no houses | 12 m row of houses at the hill foot | a town of lots on the hill |
|---|---|---|---|---|
| 5 | 23 | 0 | 5 | 6 |
| 7 | 24 | 0 | 1 | 2 |
| 99 | 26 | 0 | 4 | 8 |
| 20261126 | 24 | 0 | 3 | 4 |

Totals over 4 seeds: old 97, foot row 13, hill town 20. Built terraces stay when the need goes.
The house layouts are SYNTHETIC (the test cannot see the real lots). The tread (wear) need is not exercised, since the test grid has no wear. Crops, walls and gardeners were not run (they need Three.js).

## Please check in the game (headless build, then look)
1. Terraces only appear next to houses or footpaths: no walls on bare slopes at game start.
2. Gardeners: `GARD` reads `HL.terr` through `liveTerraces`; with none built they should idle or take the house gardens (the gardener count should be 0 until terraces exist).
3. `window.__hill.HL`: `cand.length` is the old count (about 23 to 26 per seed); `terr.length` should be 0 at start.
4. Walls and crops appear one terrace at a time as houses go up near the hill.

## Tuning
- `HLNEED.house` (26 m) controls how far a house reaches. Smaller means fewer terraces.
- `HLNEED.wearMin` (2) is an assumption about the `tread` scale. Check the real wear values in game before relying on it.
- `HLNEED.on=0` restores the old build-everything behaviour.

Backup of the pre-change file: `modules/hill.pre-need.js.bak`.
