# orgcore: organic placement of the core buildings

Forest (3 Dec 2026): the core buildings always looked artificially placed. He chose to move the civic set and also nudge the plaza basin.

**What moves (all seeded by WORLD_SEED, own PRNG, never rnd()):** Seers' Lodge, Wardens' Hall, windmill, bakery oven, mason's yard, sawpit, and the plaza basin (up to about 5 m, with its armillary, paving ring, dust ring, spokes turned a seeded angle, bazaar centre and lamps at seeded angles instead of mirrored corners).
**What stays:** the house (10,-16), the castle shelf and Great Hall site, the quarry, the gate and promenade, the cave stair, the pool. These are baked into terrain or fixed by earlier decisions.

**How:** 400 candidate sites per building inside a drift radius (36 to 40 m) of the old spot. Rejected: inside keep-clear discs (plaza, house and garden, pool, gate, cave stair), the wheat field box, closer than footprint plus 7 m to an earlier building, off the flat town. Score: a setback of 6 to 20 m from the desire lines (plaza to gate, to the house door, to the west stair, to the west spur) so buildings sit beside future footpaths, a weak pull to the old spot, and noise. A seeded pick from the 14 best. Facing: the Lodge and the Wardens' Hall turn to the nearest desire line with a small seeded twist. The yards, mill and bakery keep axis-aligned meshes (positions move, rotations do not yet).
No day numbers, no counters. The terrain on the flat shelf gives no slope signal, so terrain only enters through the clear discs and the flat-town bound.

**Wiring (build time, adopt/zorgcore.py):** ORG is made ahead of hT (the plaza paint runs earlier than the yards). Yard anchors QW stays; MY, SP, ML, BK read ORG. Plaza basin block, bazaar BZC, bazaar lamps, ground.js dust ring, grow affinity `hypot(x,z+66)`, pioneer-path targets `[0,-66]`, villages centre now use ORG.px/ORG.pz. Lodge: hamlet.js startLot uses ORG.lodge. The file is named zorgcore so it runs after adopt/wardens.py; it rewrites the Wardens anchor, hall body, banner and pack dressing in the assembled text (wardens.py is untouched).
`window.__ORG` holds the result for tests and shots.

**Saves:** anchors depend only on the seed, so a save loads to the same layout. Saves from before this build keep their lots, but the yards will have moved under them.
**Not moved (small literals left):** POI route list entries, TP teleport coordinates other than the mason's yard, festsite post (70,-12), a few `[0,-66]` fallbacks in modules that use BZC first.
**Test:** `OORT_ADOPT=./adopt python3 build.py` then `node qa/check.js` (passes). Layout across seeds: /mnt/project-files/oort-plan/orgcore-layout.png. Top-down shots: /mnt/project-files/oort-plan/orgcore/.

**11 Dec 2026 update (mason and blacksmith):** Forest disliked the smith standing 13 m from the mason's yard in the middle of town, in a row. The mason's yard now drifts toward the west fringe (nominal -80,-46, drift 30, 10 to 30 m off the desire lines, at least 12 m off the river). The blacksmith has his own seeded anchor `ORG.sm` (nominal 52,-80, drift 22, 12 to 24 m off the river for quench water, at least 60 m from the yard); smith.js reads `ORG.sm` instead of `MY.x-13`. The river centreline is a copy of `WT.riv` in water.js. Orbit check: `OORT_HTML=<build> node qa/smithmason-orbit.js`. Existing saves keep lots, but the yard and forge move.
