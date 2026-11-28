# UPDATE 2026-11-27: pre-made hill routes REMOVED (Forest's choice: "Remove routes, keep terraces")
`hill.js` now has `HLCFG.routes=false` (default). With it off the hill builds NO routes, stairs, retaining walls, benches, lookout spurs or route bridges, and seeds no wear under routes. Terrace gardens remain, now sited from seeded slope points (`hlSlopeSeeds`) instead of beside routes. Footpaths emerge from walking (builders' wear/paving). Wiring in `hill.py` is unchanged: re-adopt the same file, no build.py change beyond re-running hill.py.
- Set `HLCFG.routes=true` to get v1 back. Old file kept as `hill.routes-v1.js.bak`.
- gardeners.js: its stair lift and stair slowdown read `HL.paths`, which is now empty, so they do nothing (guarded by `HL.paths.length`). Gardeners walk to terraces by normal A*. Stairs into terraces were never built.
- Not touched: waterguard footbridges, Diviners' Gate cliff stair.
- Tested: Node plan on seeds 5 and 20261126 gives 0 routes and 1600 terrace seed points. NOT yet run in the full headless game: please check terraces still place (about 10 to 15) and the gardeners module has no errors.

---
# ADOPT: the hill (modules/hill.js, hill.py)

One module, original procedural geometry, no Three.js assets, safe for the shareable build. Files: `modules/hill.js`, `modules/hill.py` (build hook). I did not touch build.py or src/.

## What it adds
- **Meandering routes** (7 to 9 per seed): a grade-aware Dijkstra over the heightmap from the hill's foot to the summit edge (some via a shelf), merging into earlier routes like real footpaths, plus spurs to lookouts with a bench and far-bank lanes that cross the Murmur. Different every game (WORLD_SEED). Gentle ground is cheap, steep ground forces hairpins, cliffs are shut. Wear tier 1 is seeded under them with `walk()`, so NPC A* and the plot siting treat them as old ways.
- **Stairs** where the grade is over 0.27 (0.17 m risers), **retaining walls** (dry-stone courses, coping) on the downhill side and a cut-bank wall on the uphill side.
- **Bridges**: stone slab bridge where a route crosses the river, plank bridge with rope rail over gullies. River cells under a bridge are made crossable for walkers (`solid&=~1`).
- **Terrace gardens** (10 to 15 per seed, some in two tiers): contour-following slabs with a stone front wall, crop chosen per terrace (vines, herbs, vegetables, orchard, flowers; some fallow). Forest chose mixed, seeded per terrace.
- **Growth from state, no days**: terraces are planted in order of nearness to the plaza as houses finish (`U = floor((finished lots - 3) / 2)`). Path surface colour follows the tier the builders lay (`lvA`). A lot placed by other means on a terrace removes that terrace.

## Wire (hill.py does all three reps; exec it just before the final write)
1. inline hill.js before `OORT.init(...)`;
2. `ground()` chain: `hlGround(x,z,y,t)` after `HF` (walk surface for stairs, terrace slabs, bridge decks, raster 0.5 m);
3. frame: `hlTick(dt)` after `pkTick(dt);`. The first call runs `hlInit()` (about 0.2 s).
Needs in scope: THREE, scene, hAt, tread/lvA/solid, lots, CI, CJ, GW, walk, WORLD_SEED, RIV, QW (optional).

## Cost
6 draw calls (paths, walls, benches, terrace walls, crop and trunk instances), about 30k triangles, about 400 plants. Plan time 0.15 to 0.2 s.

## Tested
Headless in Chromium on the built game: no page errors, seed 20261126 gives 7 routes, 4 bridges, 8 benches, 12 terraces. Node planner on seeds 5, 7, 99 and 20261126 differ (8 to 9 routes, 3 to 6 bridges, 10 to 15 terraces). Bridge walk height checked through `hlGround`. Screenshots were taken in my scratch folder, not saved here. `window.__hill.HL.force=N` pretends N lots are finished (test only).

## Not done / please check
- Terrain is not carved; walls follow the heightfield, so a cut bank is drawn as a wall.
- NPCs do not yet prefer the stairs or enter terraces; terrace gardens keep NPC-free (bit 2 only blocks siting).
- No gardener NPCs or harvest yet (look only); no lamps on routes (builders' cobbles place those).
- Steps look pale in strong light; colours may want a tweak next to the Town Hall.
- The plan uses hAt at first frame, so it must stay after the water module's river carving (it is, being on the first frame).
