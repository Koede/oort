# cliffside: adoption note (Tidewrack skirts the sea cliff and climbs it, 5 Dec 2026)

Forest, 5 Dec: "overhaul the mechanics to replicate what we made in the top down sim", then, about the sim's shantytown: "too linear and just sticking to the inlet ... have it skirt around the ocean its on a cliffside of ... vertically too." This group does that in the game.

## Finding
The sim runs the game's own `shantytown.js`, `pierworks.js` and `pierhomes.js` unchanged (checked: the copies in `oort-sim/src-2026-12-05/` are byte for byte the game's). The sim's Fishers' Quay at 100 people (open six dawns later), the dawn roll, the 3 dawn build time, boardwalk first then pier-beside-finished-pieces, the Red Lantern gate, the home-shack overflow and the pier crew all exist in the game already (`found.js`, `shantytown.js`, `wire-overflow.js`, `pierworks.py`, `piers.py`, `dock.py`). The gap was the layout: 18 plots on two straight boards at z 13, 11 m out from the cliff, each side of the Quay pad, with the Red Lantern at x -29. This group replaces that layout; it changes none of the rules.

## What it does
Files: `modules/cliffside.js` (factory `CLmake`, one global `__CLF` for QA), `src/adopt/tidewrack.py` (build group), `modules/cliffside.test.js`.
- **Lanes along the cliff foot.** Each side of the Quay pad a lane (deck y -10.4) runs out to x -66 west and x +60 east, jogging in toward the rock as it goes (seaward z 13.1 near the pad, 6.7 to 10 further out). Shacks stand on both sides of the lane, doors to the lane (seaward row door -z, landward row door +z, the existing tidewrack2 id parity rule).
- **Finger jetties.** Forest chose these on the layout card. Seeded spurs run seaward off the lane legs (6.6 to 9.6 m, `cfg.spur*`), shacks on both flanks facing the spur (yaw ±90°) and one at the tip. Deck ids `Jn`, plot ids `Jn`; reveal by need like any deck. Lane junctions split the graph so walkers turn into a finger mid-lane.
- **Stair-streets up the face.** One a side (west from x -17 outward, east from x 36 outward; east starts past the balcony at x 30, ends before the Watergate at x 68): a connector from the lane to the rock, a ship-stair up 3 m, a landing (y -7.4) with two shacks, a second stair, a second landing (y -4.4) with two shacks. Decks on posts to the sea, rails on the sea edge. The promenade is y 0.
- **Grows by need.** Every plot names the decks that serve it (its own deck and the parent chain back to the pad). A deck is drawn and walkable only once a shack on it is started, so the boardwalk reaches out as the town needs it, never ahead of it. The first lane stretch each side and the pad links exist from the start. Upper tiers open on counts (6 and 11 shacks in the cliff layout), never days. Scoring is nearest the pad by deck distance, clumping next to built shacks, seeded jitter (`twR('shanty.plots.jit')`).
- **Seeded.** `SHANTY.seed` drives the whole layout (`mk('cl.trunk-1')` etc., same hash and generator as `twRng`). No `Math.random`, no day triggers (test enforces).
- **Walkable.** `__CLF.ground` replaces `twGround`: every shown deck is a walking surface, stairs interpolate. The Quay pad itself (x ±7.2, z 12.2..21.8, y -11, only while the Quay stands) is now a walking surface too; before only the Cove Stair landing was.
- **People follow the decks.** `__CLF.route` is a Dijkstra over the deck graph. It drives the named Tidewrack folk and the seeded residents (`tidewrack2.js` `route`), the Red Lantern patrons (`SHANTY.frame`), the warden on a raid, the overflow beds (`a.shk` door point) and routine walks home (`a.shk.cliff`). The resident's standing height follows the plot (`k.y`).
- **Reuses the pierhomes pattern**: shacks carry `k.cliff`, `k.y`, `k.yaw`, `k.tier`; a per-frame check keeps `k.g` at that height and yaw.

## Edits to existing text (all `rep` anchors in `tidewrack.py`, each matched exactly once)
`shantytown.js`: `twScore` (cliff plots scored by `__CLF.score`), `SHANTY.freePlots` (calls `__CLF.ensure`, honours the open-tier rule), the Red Lantern plot lookup (the plot flagged `lan`), `SHANTY.init` (no straight boardwalks), `SHANTY.frame` patrons. `wire-shanty.js`: `twGround`. `tidewrack2.js`: `route`, dress height, spawn height, the lantern rope line (off, each deck carries its own lamps), gull perches, warden patrol. `wire-overflow.js` (via `piers.py` text): bed door point. `homeFor` and the routine walk home.
Nothing in `build.py` or `base.html` changes. Order: runs after `dock.py` and `piers.py` (alphabetical). `__DK.DK.cfg.on=false` stops the dock module growing the old straight stubs (its bay deck at x 9.6..12.8 stays, it is part of the new network).

## Config (all in `__CLF.cfg`)
`pitch` 4.3, `skip` .05, `streets` (anchor window and direction), `openT` [0,6,11], `streetZ` 3.8, `landLen` 9, `flight` 5, `rise` 3, `maxE` 60, `maxW` -66. Keep-clear areas `__CLF.EX` (pad, Cove Stair, hoist tower, balconies at x 30 and -55 for the upper tiers).

## Notes and known edges
- Old saves: shack ids of the old 18 plots (`W0..W9`, `E0..E7`, `EX*`, `WX*`) do not exist in the new layout, so `SHANTY.load` skips them. New saves are fine (plot ids come from the seeded layout; `SHANTY.save` is unchanged). Tell Forest if old saves must carry over and a mapping will be added.
- Walkers other than the Tidewrack folk and overflow residents (town people on errands) still do not use the Cove Stair (astar ignores ground at z>0), as before.
- The tavern shed (an enterable room, `tidewrack2.js`) keeps its old enter-room height; a tavern on an upper landing is untested.
- Pier shacks (`pierhomes.js`) come after the shore plots are full (about 24 plots now, was 18), as the sim rule says.

## Test and build
`node modules/cliffside.test.js` (10 seeds: no overlaps with decks, plots or keep-clear areas, rock clearance, every plot reachable, ground continuous on every deck, tier gates, lantern at the west end, determinism, no clock reads).
Build in a scratch copy of `/mnt/project-files/oort-game/src` (plus `pack.json`, `hgt.json`): `CLIFFSIDE_JS=<path>/modules/cliffside.js OORT_ADOPT=./adopt python3 build.py`, then `node qa/check.js`.
