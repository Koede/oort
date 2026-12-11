# bldcol: every building blocks the player and the walkers; walkers go round buildings even on worn paths (Forest, 10 Dec 2026)

Module: `src/adopt/zbldcol.py` (one `rep` group; sorts after pathing and walkguard). Names added: `BCOL`, `bcBox`, `bcFrame`, `bcCross`, `bcMark`, `bcExpel1`, `bcExpel`, `bcRoute0`, `BCX`, `window.__bldcol`.

## What was wrong
- The Millstead windmill (modules/millstead.js) and the Bakery oven (bakeoven.py) added no collision box to `blk`, so the player and every walker passed through them. Found by a scene audit: every top-level building mesh was sampled on a 1 m grid and tested with `blocked()`.
- A lot's own box could drop out of `blk` while the lot stood (release, reload).
- `astar` skips cells with `solid[c]&1`, but bridge landings, stairs and redevelopment clear that bit, and a worn or paved lane through a building was still followed. Routes ended up with waypoints inside a footprint; only walkguard's detour and push-back kept bodies out.
- A building that appears under a standing walker (or a field plot or tree under a footprint) left the walker inside the box.

## What it does
1. `bcFrame` adds the mill (three crossed boxes, an octagon inside the 3.5 m footing, door side kept short) and the bakery oven box once they exist, and puts any standing lot's `L.b` back into `blk`.
2. `route` is wrapped. If the planned route crosses a live building box (not the box holding the start or the goal, not the 9 m plaza collider), the cells of that box (plus 0.6 m) go into a temporary mask `BCX`, which both `astar` copies honour, and the route is planned again, up to 3 times. If it still crosses, the first route is kept and walkguard handles it. Stats: `__bldcol.BCOL.rrOk`, `rrFail`.
3. `bcExpel1` (after every walker step) and `bcExpel` (a sweep each sim step) move a walker found inside a building box to the nearest free side. Exempt: builders in their own lot, walkers whose goal is inside that box and who are still walking, indoor, air and layered walkers.

## Tests (run from oort-game, `OORT_HTML=built.html THREE=test/three.min.js`)
- `node qa/bldcol/footprint.js` (env SEEDS, DAYS): lists every standing building (all lots, mill, bakery oven, props) through `__bldcol.foot()`. The player test needs `blocked()` true at the centre and four core corners; the walker test sends a villager through each core on both axes and fails if any 0.1 s sample sits inside it.
- `node qa/bldcol/reroute.js`: stamps a worn, paved lane (tread 200, tier 3) through every lot's box on both axes, with `CLEAR=1` also clearing the solid bit under it, asks the game's own `route`, then walks the sim. Fails if a waypoint or a sample is inside the box. Before this change: 1 of 10 runs bad with solid cells intact, 10 of 10 bad with them cleared; after: 0 and 0.
- `qa/walkguard/check.js` now reports 0 inside on seeds 1, 3, 5 (it was 1 each on seeds 1 and 3: walkers arriving at a field plot or tree under a lot).
- `qa/bldcol-orbit.js`: orbit burst plus a walk-into-it test for mill, bakery and halls (frames in `qa/shots-bldcol/`).

## Known limits
- Props block too (Forest, 10 Dec: "yes all block movement"): `bcProps` (every 8 sim steps and each frame) keeps boxes for Market Ring stall counters and posts (BZ.stalls), crafting stations and shops once bought (shops.js SITES via `__SHOPS`, rotated counter rectangles as strips), and ore veins (shrink with the vein stage, gone when mined out). Empty station marker posts are thin and stay walk-through; the customer side of a stall counter stays open.
- Rare walkers whose goal is inside a footprint still arrive there, then get moved to the edge on the next step.
